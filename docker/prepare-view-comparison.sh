#!/usr/bin/env bash
# Feed the same logical snapshot to two disposable databases.
set -euo pipefail
cd "$(dirname "$0")/.."

source_db=$(docker compose exec -T ozmadb sh -ec '
    test "$DB_NAME" = ozmadb && test "$DB_USER" = ozmadb && printf "%s" "$DB_HOST"
')
case "$source_db" in
    postgres|pgrust) ;;
    *) echo "Expected a local PostgreSQL or PGRust source." >&2; exit 1 ;;
esac
docker image inspect ozma-pgrust:local >/dev/null
docker build -t ozma-view-comparison:local -f docker/Dockerfile.view-comparison docker

tmp=$(mktemp -d)
network=
pg=
rust=
cleanup() {
    if [[ -n "$pg" ]]; then docker rm -fv "$pg" >/dev/null 2>&1 || true; fi
    if [[ -n "$rust" ]]; then docker rm -fv "$rust" >/dev/null 2>&1 || true; fi
    if [[ -n "$network" ]]; then docker network rm "$network" >/dev/null || true; fi
    rm -f "$tmp/snapshot"
    rmdir "$tmp"
}
trap cleanup EXIT

start_copy() {
    docker run --rm -d --network ozma-compat --name "$1" --shm-size 4g \
        --entrypoint /bin/sh "$2" -ec '
            export POSTGRES_PASSWORD="$(cat /proc/sys/kernel/random/uuid)"
            exec docker-entrypoint.sh postgres
        '
}

network=$(docker network create --internal ozma-compat)
pg=$(start_copy ozma-compat-pg postgres:19)
rust=$(start_copy ozma-compat-pgrust ozma-pgrust:local)
for db in "$pg" "$rust"; do
    for ((i=0; i<60; i++)); do
        docker exec "$db" pg_isready -h 127.0.0.1 -U postgres >/dev/null && break
        sleep 1
    done
    if ((i == 60)); then echo "Database copy did not start." >&2; exit 1; fi
    {
        docker compose exec -T ozmadb printenv DB_PASSWORD
        cat docker/init-comparison-db.sql
    } | docker exec -i "$db" sh -ec '
        IFS= read -r app_password
        export app_password
        exec psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres
    '
done

restore_copy() {
    docker exec -i "$1" psql -Xq -v ON_ERROR_STOP=1 -U ozmadb -d ozmadb >/dev/null
}

# A pipe avoids writing a dump to disk. Wait for both restores, including
# the reader whose exit code is outside the foreground pipeline.
mkfifo "$tmp/snapshot"
restore_copy "$rust" <"$tmp/snapshot" &
reader=$!
status=0
docker compose exec -T "$source_db" pg_dump --lock-wait-timeout=10s -U postgres -d ozmadb --no-owner --no-privileges |
    tee "$tmp/snapshot" | restore_copy "$pg" || status=$?
wait "$reader" || status=$?
if ((status != 0)); then echo "Snapshot import failed." >&2; exit "$status"; fi

for db in "$pg" "$rust"; do
    docker exec "$db" psql -X -v ON_ERROR_STOP=1 -U postgres -d ozmadb -c 'analyze'
done
# Never publish this API. It compiles queries as root inside the internal network.
image=$(docker inspect --format '{{.Image}}' "$(docker compose ps -q ozmadb)")
docker compose exec -T ozmadb printenv DB_PASSWORD |
    docker run --rm -i --network ozma-compat --name ozma-compat-pg-api \
        -e DB_HOST=ozma-compat-pg -e DB_USER=ozmadb -e DB_NAME=ozmadb \
        -e EXTERNAL_ORIGIN=https://localhost \
        -e EXTRA_JSON_CONFIG='{"ozmaDB":{"instance":{"disableSecurity":true},"javaScript":{"http":{"enabled":false}}}}' \
        --entrypoint /bin/sh "$image" -ec '
            IFS= read -r DB_PASSWORD
            export DB_PASSWORD
            exec /usr/local/bin/docker-entrypoint.sh
        '
