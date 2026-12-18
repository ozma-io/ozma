-- Rank eligible payments before sorting products by start time. The old count
-- returned zero for an undated payment, even if other payments were dated.
do $migration$
declare
    target record;
    insert_pos integer;
    body text;
    previous constant text := $old$left join fin.transactions as t
  on t.action = afb.action
 and t.request=>request_status in (6, 7, 11, 13, 15, 18)
 and
      (
    select count(1)
    from fin.transactions as x
    where x.action = t.action
      and x.request=>request_status in (6, 7, 11, 13, 15, 18)
      and (x.transaction_date < t.transaction_date
           or (x.transaction_date = t.transaction_date and x.id <= t.id))
  ) = afb.action_limit$old$;
    ranked constant text := $new$left join (
    select
        tr.action,
        tr.transaction_date,
        case when tr.transaction_date is null then 0
             else row_number() over (
                 partition by tr.action
                 order by tr.transaction_date, tr.id
             )
        end as payment_no
    from fin.transactions as tr
    where tr.action is not null
      and tr.request=>request_status in (6, 7, 11, 13, 15, 18)
) as t on t.action = afb.action and t.payment_no = afb.action_limit$new$;
    filters constant text := $where$
where
    ($id is null or basket = $id)
    and ($action is null or afb.action = $action)$where$;
    by_id constant text := e'\norder by afb.action desc, afb.basket desc';
    by_date constant text := e'\norder by afb.action=>action_datetime desc nulls last, afb.action desc, afb.basket desc';
    replacement constant text := ranked || filters || by_date;
begin
    select v.id, v.query into target
    from public.user_views as v
    join public.schemas as s on s.id = v.schema_id
    where s.name = 'crm' and v.name = 'actions_for_baskets'
    for update of v;

    if not found then
        raise exception 'View crm.actions_for_baskets not found';
    end if;

    insert_pos := strpos(lower(target.query), 'for insert into');
    if insert_pos is null or insert_pos = 0 or
        lower(substr(target.query, insert_pos)) !~ '^for insert into\s+crm\.actions_for_baskets\s*$' then
        raise exception 'Unexpected insert target in crm.actions_for_baskets';
    end if;
    body := rtrim(left(target.query, insert_pos - 1), e' \t\r\n');
    if right(body, length(replacement)) = replacement then
        return;
    end if;
    if right(body, length(by_id)) = by_id then
        body := left(body, -length(by_id));
    elsif right(body, length(by_date)) = by_date then
        body := left(body, -length(by_date));
    end if;
    if right(body, length(previous || filters)) <> (previous || filters) then
        raise exception 'Unexpected query for crm.actions_for_baskets';
    end if;

    update public.user_views
    set query = left(body, -length(previous || filters)) || replacement
        || e'\n\n' || substr(target.query, insert_pos)
    where id = target.id;
end
$migration$;
