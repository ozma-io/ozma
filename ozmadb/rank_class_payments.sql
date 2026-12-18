-- Keep the original status filter and the zero count on undated rows.
-- Restrict the window to the current class before numbering its payments.
do $migration$
declare
    target record;
    previous constant text := $old$left join fin.transactions as t
    on t.action = actions.id
    and t.request=>request_status in (6, 7, 11, 13, 15, 18)
    and
        (
        select count(1)
        from fin.transactions as x
        where x.action = t.action
        and x.request=>request_status in (6, 7, 11, 13, 15, 18)
        and (x.transaction_date < t.transaction_date
            or (x.transaction_date = t.transaction_date and x.id <= t.id))
    ) = actions."limit"$old$;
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
    where tr.action = $id
      and tr.request=>request_status in (6, 7, 11, 13, 15, 18)
) as t on t.action = actions.id and t.payment_no = actions."limit"$new$;
    start_pos integer;
begin
    select v.id, v.query into target
    from public.user_views as v
    join public.schemas as s on s.id = v.schema_id
    where s.name = 'crm' and v.name = 'class_form'
    for update of v;

    if not found or target.query is null then
        raise exception 'View crm.class_form not found';
    end if;
    if strpos(target.query, ranked) > 0 and strpos(target.query, previous) = 0 then
        return;
    end if;

    start_pos := strpos(target.query, previous);
    if start_pos = 0 or strpos(target.query, ranked) > 0
        or lower(substr(target.query, start_pos + length(previous)))
            !~ '^\s+where\s+actions\.id\s*=\s*\$id\s+for insert into\s+crm\.actions\s*$' then
        raise exception 'Unexpected payment lookup or class filter in crm.class_form';
    end if;

    update public.user_views
    set query = left(target.query, start_pos - 1) || ranked
        || substr(target.query, start_pos + length(previous))
    where id = target.id;
end
$migration$;
