#!/usr/bin/env bash
# Only the two isolated compatibility containers, never the working instance.
set -euo pipefail
cd "$(dirname "$0")"
{
    docker compose exec -T ozmadb printenv DB_PASSWORD
    docker exec -i ozma-compat-pg psql -XqAt -v ON_ERROR_STOP=1 -U ozmadb -d ozmadb <<'SQL'
begin read only;
set local statement_timeout = '120s';
select format('select json_build_array(''id'', %L, %L, id) from %I.%I order by id desc limit 1',
              s.name, e.name, s.name, e.name)
from public.entities e join public.schemas s on e.schema_id = s.id
join information_schema.columns c on c.table_schema = s.name and c.table_name = e.name and c.column_name = 'id'
\gexec
with recent as (
    select distinct on (request->'source'->>'schema', request->'source'->>'name')
        request->'source'->>'schema' as schema_name, request->'source'->>'name' as view_name, request->'args' as args
    from public.events
    where type = 'getUserView' and error is null and request->'source'->>'type' = 'named'
      and jsonb_typeof(request->'args') = 'object'
    order by request->'source'->>'schema', request->'source'->>'name', id desc
)
select json_build_array('case', s.name, v.name, r.args)
from public.user_views v join public.schemas s on s.id = v.schema_id
left join recent r on r.schema_name = s.name and r.view_name = v.name
order by s.name, v.name;
commit;
SQL
} | docker run --rm -i --network ozma-compat --mount "type=bind,src=$PWD/compare-user-views.py,dst=/compare.py,readonly" \
        ozma-view-comparison:local python /compare.py "$@"
