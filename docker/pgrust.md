# Local PGRust compatibility and comparison

Use the Ozma repository root. Keep the working Compose stack running on PostgreSQL 19.
The PGRust overlay assigns only OzmaDB to PGRust. Start only the database until
the OzmaDB context and critical views work. Keycloak and reports stay on PostgreSQL.

```sh
git clone -b codex/ozma-lockrows https://github.com/vientooscuro/pgrust.git ../pgrust
docker build -t ozma-pgrust:local -f docker/Dockerfile.pgrust \
    --build-arg PGRUST_BUILD_ID="$(git -C ../pgrust rev-parse --short HEAD)" ../pgrust
docker/copy-to-pgrust.sh
```

The copy uses a new volume and refuses to replace the application role. The local
application role owns imported objects. Source grants and owners are omitted.
This is a snapshot, with no replication or write forwarding. Never attach the
PostgreSQL 19 data directory to PGRust. Keep the source idle during both copies.

## Query comparison

Run `docker/prepare-view-comparison.sh` in a separate terminal. It creates a
disposable PostgreSQL baseline and starts an isolated OzmaDB compiler with
outbound HTTP disabled. Its internal API runs as root. Keep it off host ports.
The temporary database is removed on container stop. Allow space for both copies.
Wait until the API is listening. When the machine is idle, run
`docker/compare-user-views.sh > /tmp/ozma-views.csv`.

The compiler supplies the SQL and parameters for the first 50 rows via
`/explain` with analysis disabled. Both engines receive the same read-only row
query over libpq in UTC. This excludes separate attribute queries, the UI,
per-view session pragmas and HTTP overhead. Arguments use the latest successful
named call when available, otherwise defaults or typed samples. References use
a recent ID when available. Synthetic parameters can yield empty results.

After one warmup the script alternates engine order and reports three-run
medians in milliseconds, including result transfer. SQLSTATE 57014 can indicate
the five-second statement timeout. Only compare successful rows marked
`equal`. The check compares ordered text-protocol values across all runs.
Ordering, formatting and volatile expressions can all produce different hashes.
The CSV contains no query text, arguments or returned field values.

Stop the disposable baseline and detach the comparison network after use.
These commands preserve the PGRust volume.

```sh
docker stop ozma-compat-pg-api ozma-compat-pg
docker network disconnect ozma-compat "$(docker compose -f docker-compose.yml -f docker-compose.pgrust.yml ps -q pgrust)"
docker network rm ozma-compat
```
