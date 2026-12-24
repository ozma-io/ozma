# Form modes

Declare an `enum` or `string` argument with a default value. Put its name in `@form_mode_argument`, and list the modes with their button captions in `@form_modes`.

```sql
{ $id reference(base.people), $presentation enum('admin', 'marketing') default 'admin' }:
select
    @type = 'form',
    @form_mode_argument = 'presentation',
    @form_modes = [
        { value: 'admin', caption: 'View as admin' },
        { value: 'marketing', caption: 'View as marketing' }
    ],
    @block_sizes = array[12],
    @form_mode_overrides = { marketing: { block_sizes: array[6, 6] } },
    last_name,
    first_name @{ form_mode_overrides = { marketing: { form_block: 1 } } },
    case when $presentation = 'admin' then passport_no end as passport_no @{
        form_mode_scope = 'admin'
    }
from base.people
where id = $id
```

- `form_mode_overrides` overrides form or field attributes in a mode. `form_order` sets the order of fields inside a block.
- `form_mode_scope` shows a field only in one mode. To remove the value from the query result too, use `$presentation` in an OzmaQL condition. Access to rows and fields is still controlled by OzmaDB.
- The switch passes a new argument value to the same user view and keeps the other arguments. To open a certain mode from a link, pass `presentation: 'marketing'` in its `args`.
