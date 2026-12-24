const maxRows = 100
const maxFields = 500

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const isInt = (value) =>
  Number.isInteger(value) && value >= -(2 ** 31) && value < 2 ** 31

const isName = (value) => typeof value === 'string' && value.length > 0

const parseOperations = (input, restoring) => {
  if (!Array.isArray(input) || input.length === 0 || input.length > maxRows) {
    return null
  }

  const rowKeys = new Set()
  const operations = []
  let fieldCount = 0

  for (const row of input) {
    if (
      !isObject(row) ||
      !isObject(row.entity) ||
      !isName(row.entity.schema) ||
      !isName(row.entity.name) ||
      !isInt(row.id)
    ) {
      return null
    }

    const { schema, name } = row.entity
    const entityKey = JSON.stringify([schema, name])
    const rowKey = JSON.stringify([schema, name, row.id])
    const values = restoring ? row.restore : row.fields
    if (rowKeys.has(rowKey) || !isObject(values)) {
      return null
    }
    rowKeys.add(rowKey)

    const fields = Object.keys(values)
    fieldCount += fields.length
    if (
      fields.length === 0 ||
      fieldCount > maxFields ||
      (restoring &&
        (!isObject(row.expected) ||
          Object.keys(row.expected).length !== fields.length ||
          fields.some((field) => !Object.hasOwn(row.expected, field))))
    ) {
      return null
    }

    operations.push({
      entity: { schema, name },
      entityKey,
      id: row.id,
      fields: fields.sort(),
      values,
      expected: restoring ? row.expected : null,
    })
  }

  return operations
}

const valueSupported = (column, value) => {
  if (value === null && !column.isNullable) return false
  const type = column.fieldType?.type
  switch (type) {
    case 'string':
    case 'enum':
      return value === null || typeof value === 'string'
    case 'uuid':
      return (
        value === null ||
        (typeof value === 'string' &&
          /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/iu.test(
            value,
          ))
      )
    case 'date':
      return (
        value === null ||
        (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/u.test(value))
      )
    case 'bool':
      return value === null || typeof value === 'boolean'
    case 'int':
    case 'reference':
      return value === null || isInt(value)
    default:
      return false
  }
}

const unavailable = (error) =>
  error instanceof OzmaDBError &&
  (error.error === 'accessDenied' ||
    error.error === 'entryNotFound' ||
    error.error === 'request')

const readable = async (read) => {
  try {
    return await read()
  } catch (error) {
    if (unavailable(error)) return null
    throw error
  }
}

const prepareOperations = async (operations) => {
  const entityInfo = new Map()
  for (const operation of operations) {
    if (operation.entity.schema === 'public') return false
    if (!entityInfo.has(operation.entityKey)) {
      const info = await readable(() => OzmaDB.getEntityInfo(operation.entity))
      if (!info?.access?.select || info.isFrozen || info.isAbstract)
        return false
      entityInfo.set(operation.entityKey, info)
    }

    const info = entityInfo.get(operation.entityKey)
    const columns = operation.fields.map((field) =>
      Object.hasOwn(info.columnFields, field) ? info.columnFields[field] : null,
    )
    const valid = columns.every((column, index) => {
      const field = operation.fields[index]
      return (
        column?.access?.select === true &&
        column.access.update === true &&
        column.hasUpdateTriggers === false &&
        column.isImmutable === false &&
        valueSupported(column, operation.values[field]) &&
        (operation.expected === null ||
          valueSupported(column, operation.expected[field]))
      )
    })
    if (!valid) return false
    operation.columns = columns
  }

  return true
}

const readFields = async ({ entity, id, fields, columns }) => {
  const table = [entity.schema, entity.name]
    .map((name) => formatOzmaQLName(name))
    .join('.')
  const names = fields.map((name) => formatOzmaQLName(name)).join(', ')
  // Staging uses the concrete subtype. Reading it explicitly avoids qualifying
  // a descendant whose own update triggers were not checked.
  const query = `{ $row_id int }: select ${names} from only ${table} where id = $row_id`
  const response = await readable(() =>
    OzmaDB.getUserView({ type: 'anonymous', query }, { row_id: id }),
  )
  if (response?.result.rows.length !== 1) return null

  const values = response.result.rows[0].values
  if (
    values.length !== fields.length ||
    !values.every((entry, index) => valueSupported(columns[index], entry.value))
  ) {
    return null
  }

  return Object.fromEntries(
    fields.map((field, index) => [field, values[index].value]),
  )
}

const update = async (operations) => {
  const results = []
  for (const { entity, id, values } of operations) {
    const updatedId = await OzmaDB.updateEntity(entity, id, values)
    if (updatedId !== id) throw new Error('Unexpected Studio update result')
    results.push({ type: 'update', id })
  }
  return results
}

const inverse = (operation, before, after) => {
  const fields = operation.fields.filter(
    (field) => before[field] !== after[field],
  )
  if (fields.length === 0) return []
  const pick = (record) =>
    Object.fromEntries(fields.map((field) => [field, record[field]]))
  return [
    {
      entity: operation.entity,
      id: operation.id,
      expected: pick(after),
      restore: pick(before),
    },
  ]
}

export default async function studioReversibleUpdate({
  mode,
  operations: input,
}) {
  if (mode === 'capabilities') {
    return { status: 'available', version: 1, maxRows, maxFields }
  }
  const restoring = mode === 'restore'
  if (!restoring && mode !== 'apply')
    throw new Error('Invalid Studio update mode')

  const unavailable = { status: restoring ? 'conflict' : 'unsupported' }
  const operations = parseOperations(input, restoring)
  if (operations === null || !(await prepareOperations(operations)))
    return unavailable

  const before = []
  for (const operation of operations) {
    const current = await readFields(operation)
    if (
      current === null ||
      (restoring &&
        operation.fields.some(
          (field) => current[field] !== operation.expected[field],
        ))
    ) {
      return unavailable
    }
    before.push(current)
  }

  const results = await update(operations)
  const undo = []
  for (const [index, operation] of operations.entries()) {
    const after = await readFields(operation)
    if (restoring) {
      if (
        after === null ||
        operation.fields.some(
          (field) => after[field] !== operation.values[field],
        )
      ) {
        // Throw after the write so the HTTP action rolls back the entire request.
        throw new Error('Unable to verify Studio restore')
      }
    } else if (after === null) {
      // A permitted write may make a row disappear from the caller's read scope.
      return { status: 'applied', results, undo: [] }
    } else {
      undo.push(...inverse(operation, before[index], after))
    }
  }

  return restoring
    ? { status: 'restored' }
    : { status: 'applied', results, undo }
}
