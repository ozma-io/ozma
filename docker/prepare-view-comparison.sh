#!/usr/bin/env bash
# Prepare a disposable PostgreSQL baseline next to a fresh PGRust copy.
set -euo pipefail
cd "$(dirname "$0")/.."
docker build -t ozma-view-comparison:local -f docker/Dockerfile.view-comparison docker
rust=$(docker compose -f docker-compose.yml -f docker-compose.pgrust.yml ps -q pgrust)
test -n "$rust"
docker network create --internal ozma-compat
docker network connect --alias pgrust ozma-compat "$rust"
docker run --rm --network ozma-compat --name ozma-compat-pg --shm-size 4g \
    -e POSTGRES_PASSWORD="$(openssl rand -hex 32)" -d postgres:19
for ((i=0; i<60; i++)); do
    docker exec ozma-compat-pg pg_isready -h 127.0.0.1 -U postgres >/dev/null && break
    sleep 1
done
{
    docker compose exec -T ozmadb printenv DB_PASSWORD
    cat docker/init-comparison-db.sql
} | docker exec -i ozma-compat-pg sh -ec '
    IFS= read -r app_password
    export app_password
    exec psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres
'
docker compose exec -T postgres pg_dump --lock-wait-timeout=10s -U postgres -d ozmadb --no-owner --no-privileges |
    docker exec -i ozma-compat-pg psql -Xq -v ON_ERROR_STOP=1 -U ozmadb -d ozmadb >/dev/null
for db in ozma-compat-pg "$rust"; do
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
