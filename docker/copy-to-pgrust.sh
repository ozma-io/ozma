#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

target=(docker compose -f docker-compose.yml)
if [[ -f docker-compose.override.yml ]]; then
    target+=(-f docker-compose.override.yml)
fi
target+=(-f docker-compose.pgrust.yml)
docker compose exec -T ozmadb sh -ec '
    test "$DB_HOST" = postgres && test "$DB_NAME" = ozmadb &&
    test "$DB_USER" = ozmadb && test -n "$DB_PASSWORD"
' || { echo "Expected a running local OzmaDB on postgres." >&2; exit 1; }
"${target[@]}" up -d --wait pgrust
# Refuse to overwrite any previous copy, including a partial import.
{
    docker compose exec -T ozmadb printenv DB_PASSWORD
    cat docker/init-comparison-db.sql
} | "${target[@]}" exec -T pgrust sh -ec '
    IFS= read -r app_password
    export app_password
    exec psql -X -v ON_ERROR_STOP=1 -U postgres -d postgres
'

docker compose exec -T postgres pg_dump --lock-wait-timeout=10s -U postgres -d ozmadb --no-owner --no-privileges |
    "${target[@]}" exec -T pgrust psql -Xq -v ON_ERROR_STOP=1 -U ozmadb -d ozmadb >/dev/null
