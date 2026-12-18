# Local PGRust compatibility and comparison

Use the Ozma repository root. For the first migration, run the local stack on
PostgreSQL 19 while preparing a PGRust copy. The overlay changes the database
host only for OzmaDB. Keycloak and reports keep using PostgreSQL.

```sh
git clone -b codex/ozma-lockrows https://github.com/vientooscuro/pgrust.git ../pgrust
docker build -t ozma-pgrust:local -f docker/Dockerfile.pgrust \
    --build-arg PGRUST_BUILD_ID="$(git -C ../pgrust rev-parse --short HEAD)" ../pgrust
docker/copy-to-pgrust.sh
```

The copy uses a new volume and refuses to replace the application role. The local
application role owns imported objects. Source grants and owners are omitted.
This is a snapshot, with no replication or write forwarding. Never attach the
PostgreSQL 19 data directory to PGRust. Keep the source idle from the first
copy until cutover. Skip this step if the local instance already uses PGRust.

For a performance build on the same CPU that runs the database, add
`--build-arg PGRUST_NATIVE=1` to `docker build`. This selects ThinLTO, one
codegen unit and `target-cpu=native` inside the build VM. Keep the default
portable build for distribution, remote builders or emulation. Record the
build option alongside the commit when comparing results. Rebuilding an
existing deployment does not require a new data copy.

### Profile-guided build

Use a merged LLVM instrumentation profile from a compatible PGRust build,
Rust toolchain and CPU. Keep the profile outside both checkouts. Store each
profile under the revision used for training. This example uses the profile
for the current checkout.

```sh
rev="$(git -C ../pgrust rev-parse --short=8 HEAD)"
profile="$HOME/.local/share/ozma/profiles/$rev.profdata"
test -s "$profile" && docker build -t ozma-pgrust:profiled -f docker/Dockerfile.pgrust \
    --build-arg PGRUST_BUILD_ID="$rev" \
    --build-arg PGRUST_NATIVE=1 \
    --build-arg PGRUST_PGO_SHA256="$(shasum -a 256 "$profile" | cut -d ' ' -f 1)" \
    --secret "id=pgrust_pgo,src=$profile" ../pgrust
```

The digest participates in the build cache key. The profile exists only in
the build step. With Rust 1.96 and LLVM 22, the default profiled server build
crashed during ThinLTO on this workload. The build above succeeded with
indirect call promotion disabled and reduced imports of hot functions.
Repeat the comparison on held-out views after changing the compiler or profile.
Report trained and held-out results separately when evaluating a complete
workload.

## Local cutover

Verify the restored database, context initialization and critical views first.
Check that the set of views with `allow_broken` did not grow during startup.
Confirm that the source has not changed since the copy. For persistent local
use, set the following variable in the ignored root `.env` on macOS or Linux.
Omit `docker-compose.override.yml` from the list if the file is absent.

```dotenv
COMPOSE_FILE=docker-compose.yml:docker-compose.override.yml:docker-compose.pgrust.yml
```

```sh
docker compose up -d --no-deps --wait pgrust
docker compose up -d --no-deps --wait ozmadb
docker compose exec -T ozmadb printenv DB_HOST
```

The last command should print `pgrust`. Verify a signed-in read through the
local API. Changes after cutover are stored only in PGRust. Switching back
to the previous PostgreSQL copy would hide those changes. Before reversing
the cutover, reconcile new writes or restore a fresh logical copy.

## Query comparison

Build `ozma-pgrust:local` from the fork you want to check. Run
`docker/prepare-view-comparison.sh` in a separate terminal. It reads the
active OzmaDB service's `DB_HOST` and streams a single logical snapshot into
two disposable databases on an internal Docker network. Allow disk space for
both databases. Only the copies receive statistics updates and test queries.
The temporary OzmaDB compiler runs as root with outbound HTTP disabled.
Keep it off host ports. Wait until the API is listening. When the machine
is idle and a benchmark is wanted, run `docker/compare-user-views.sh`.

The compiler supplies the SQL and parameters for the first 50 rows via
`/explain` with analysis disabled. Both engines receive the same read-only row
query over libpq in UTC. This excludes separate attribute queries, the UI,
per-view session pragmas and HTTP overhead. Arguments use the latest successful
named call when available, otherwise defaults or typed samples. References use
a recent ID when available. Synthetic parameters can yield empty results.

After one warmup the script alternates engine order and reports three-run
medians in milliseconds, including result transfer. SQLSTATE 57014 can indicate
the five-second statement timeout. Only compare successful rows marked
`equal`. The check compares ordered text-protocol values, column names, type
OIDs and type modifiers across all runs. User-defined types can have different
OIDs on logically identical copies.
Ordering, formatting and volatile expressions can all produce different hashes.
The CSV contains no query text, arguments or returned field values.

For slow views and per-trial diagnostics, use
`docker/compare-user-views.sh --timeout 30 --details`. The extra columns
include each first execution and three timed trials, the engine that ran
first, row order stability, duplicate-preserving unordered equality
(`row_bag`), column equality and any engine diagnostic IDs. Repeated
unnamed queries can reuse a plan. Compare first calls separately when
assessing the cost of preparing a new query.

For an ordering difference, check the outermost `order by` and the input
to the sort on both engines. The same PostgreSQL query can produce several
valid sequences, especially with parallel scans. When the page boundary
splits a tie, even the set of rows on that page can differ. On a disposable
copy, compare the ranks of both pages against the full PostgreSQL result
using `dense_rank() over (order by ...)` with the original sort expressions.
Preserve duplicates when matching rows. Keep these checks separate from
exact matches. Do not add a hidden key or change a stored view just to
stabilize a benchmark.

Stop the temporary API after use. The preparation script removes the two
database containers, their anonymous volumes and the comparison network on
exit. The working services and their volumes stay online.

```sh
docker stop ozma-compat-pg-api
```
