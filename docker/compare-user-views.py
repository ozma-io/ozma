"""Replay OzmaDB row queries on isolated copies without logging field values."""
import argparse
import csv
import hashlib
import http.client
import json
import re
import statistics
import sys
import time
from urllib.parse import quote

import psycopg
from psycopg import pq

SUMMARY = ["schema", "view", "arguments", "pg_status", "rust_status", "pg_ms", "rust_ms",
           "pg_rows", "rust_rows", "values"]
DETAILS = [f"{engine}_{trial}_ms" for engine in ("pg", "rust") for trial in ("warm", 1, 2, 3)]
DETAILS += ["ordered_stability", "row_bag", "columns", "first_engine", "pg_diagnostic", "rust_diagnostic"]

conn = http.client.HTTPConnection("ozma-compat-pg-api", 5000, timeout=300)


def request(path, body=None):
    payload = json.dumps(body) if body is not None else None
    try:
        conn.request("POST" if payload else "GET", path, payload, {"Content-Type": "application/json"})
        response = conn.getresponse()
        raw = response.read()
        if response.status != 200:
            return f"http_{response.status}", None
        return "ok", json.loads(raw)
    except (OSError, http.client.HTTPException, ValueError) as exc:
        conn.close()
        return type(exc).__name__, None


def sample(field, ids):
    kind = field["type"]
    if kind == "reference":
        ref = field["entity"]
        return ids.get((ref["schema"], ref["name"]), 1)
    if kind == "enum":
        return next(iter(field["values"]), "")
    return {"int": 1, "decimal": 1, "string": "", "bool": False, "json": {},
            "date": time.strftime("%Y-%m-%d"), "datetime": time.strftime("%Y-%m-%dT00:00:00Z"),
            "interval": "00:00:00", "uuid": "00000000-0000-0000-0000-000000000000",
            "array": []}.get(kind)


# OzmaDB emits numbered @ parameters. Never substitute into quoted identifiers or literals.
TOKEN = re.compile(r"""[eE]'(?:\\.|''|[^'\\])*'|'(?:''|[^'])*'|"(?:""|[^"])*"|--[^\n]*|/\*.*?\*/|@(\d+)""", re.S)


def bind(part):
    params = {}

    def replace(match):
        key = match.group(1)
        if key is None:
            return match.group()
        params.setdefault(key, len(params) + 1)
        return f"${params[key]}"

    sql = TOKEN.sub(replace, part["query"])

    def encode(value):
        if value is None:
            return None
        if isinstance(value, list):
            return psycopg.adapt.Transformer().get_dumper(value, psycopg.adapt.PyFormat.TEXT).dump(value)
        return (value if isinstance(value, str) else json.dumps(value)).encode()

    return sql.encode(), [encode(part["parameters"][k]) for k in params]


def run(db, query):
    sql, params = query
    start = time.perf_counter_ns()
    result = db.pgconn.exec_params(sql, params)
    elapsed = (time.perf_counter_ns() - start) / 1e6
    if result.status != pq.ExecStatus.TUPLES_OK:
        code = result.error_field(pq.DiagnosticField.SQLSTATE)
        # The full error may contain field values. Retain only a diagnostic ID.
        message = result.error_field(pq.DiagnosticField.MESSAGE_PRIMARY) or b""
        diag = re.search(rb"\bD[0-9]{3,6}\b", message)
        return code.decode() if code else "error", None, None, diag[0].decode() if diag else ""
    # Sort a second copy of the row hashes to distinguish reordering from
    # different page contents. Duplicate rows must retain their multiplicity.
    columns = tuple((result.fname(i), result.ftype(i), result.fmod(i)) for i in range(result.nfields))
    rows = []
    for row in range(result.ntuples):
        digest = hashlib.sha256()
        for col in range(result.nfields):
            value = result.get_value(row, col)
            digest.update(b"-" if value is None else str(len(value)).encode() + b":" + value)
        rows.append(digest.digest())
    return "ok", (tuple(rows), tuple(sorted(rows)), columns), elapsed, ""


def compare(case, ids, first, dbs):
    _, schema, name, recorded = case
    path = "/views/by_name/" + quote(schema, safe="") + "/" + quote(name, safe="")
    status, meta = request(path + "/info")
    if status != "ok":
        return [schema, name, "unknown", "info_" + status, "skipped", "", "", "", "", "unknown"]
    required = [arg for arg in meta["info"]["arguments"] if not arg["optional"]]
    if recorded is not None and all(arg["name"] in recorded for arg in required):
        args = recorded
        source = "recorded"
    else:
        args = {arg["name"]: sample(arg["argType"], ids) for arg in required}
        source = "sample" if args else "defaults"
    body = {"args": args, "chunk": {"limit": 50}}
    status, plan = request(path + "/explain", {**body, "analyze": False})
    if status != "ok":
        return [schema, name, source, "explain_" + status, "skipped", "", "", "", "", "unknown"]
    try:
        query = bind(plan["rows"])
    except (KeyError, ValueError, TypeError, psycopg.Error):
        return [schema, name, source, "bind_error", "skipped", "", "", "", "", "unknown"]
    times = [[""] * 4 for _ in dbs]
    states = ["ok", "ok"]
    signatures = [[], []]
    diagnostics = ["", ""]
    for iteration in range(4):
        lead = first ^ (iteration % 2)
        for side in (lead, 1 - lead):
            states[side], result, elapsed, diagnostics[side] = run(dbs[side], query)
            if states[side] == "ok":
                signatures[side].append(result)
                times[side][iteration] = round(elapsed, 6)
        if states != ["ok", "ok"]:
            break
    medians = [round(statistics.median(t[1:]), 6) if "" not in t else "" for t in times]
    counts = [len(s[-1][0]) if s else "" for s in signatures]
    match = stable = bag = columns = "unknown"
    if states == ["ok", "ok"]:
        both = signatures[0] + signatures[1]
        match = "equal" if len(set(both)) == 1 else "different_or_unstable"
        unstable = [engine for engine, results in zip(("pg", "rust"), signatures) if len(set(results)) > 1]
        stable = "+".join(unstable) or "stable"
        bag = "equal" if len({s[1] for s in both}) == 1 else "different"
        columns = "equal" if len({s[2] for s in both}) == 1 else "different"
    return [schema, name, source, *states, *medians, *counts, match,
            *times[0], *times[1], stable, bag, columns, ("pg", "rust")[first], *diagnostics]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--details", action="store_true", help="Include each trial and comparison diagnostics")
    parser.add_argument("--timeout", type=int, default=5, help="Statement timeout in seconds (default 5)")
    options = parser.parse_args()
    if not 1 <= options.timeout <= 3600:
        parser.error("timeout must be between 1 and 3600 seconds")
    password = sys.stdin.readline().rstrip("\n")
    dbs = [psycopg.connect(host=host, user="ozmadb", dbname="ozmadb", password=password, autocommit=True)
           for host in ("ozma-compat-pg", "ozma-compat-pgrust")]
    for db in dbs:
        db.execute("set default_transaction_read_only = on")
        db.execute(f"set statement_timeout = '{options.timeout}s'")
        db.execute("set timezone = 'UTC'")
    cases, ids = [], {}
    for line in sys.stdin:
        item = json.loads(line)
        if item[0] == "id":
            ids[tuple(item[1:3])] = item[3]
        else:
            cases.append(item)
    if not cases or request("/check_access")[0] != "ok":
        sys.exit("Missing cases or unavailable API")
    writer = csv.writer(sys.stdout)
    fields = SUMMARY + DETAILS if options.details else SUMMARY
    writer.writerow(fields)
    for index, case in enumerate(cases):
        row = compare(case, ids, index % 2, dbs)
        writer.writerow(row[:len(fields)] + [""] * (len(fields) - len(row)))
        sys.stdout.flush()


if __name__ == "__main__":
    main()
