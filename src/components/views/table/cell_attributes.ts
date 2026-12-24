import type {
  ITableCombinedUserView,
  ITableExtendedRowCommon,
} from '@/components/views/Table.vue'

export const tableCellAttr = (
  view: ITableCombinedUserView,
  row: ITableExtendedRowCommon,
  column: number,
  name: string,
): unknown => {
  const value = row.values[column]?.attributes?.[name]
  if (value !== undefined) return value
  const columnValue = view.columnAttributes[column][name]
  if (columnValue !== undefined) return columnValue
  const rowValue = row.attributes?.[name]
  if (rowValue !== undefined) return rowValue
  return view.attributes[name]
}

export const isSingleLineCellText = (text: string): boolean =>
  !/[\r\n\u2028\u2029]|<br\b[^>]*>/iu.test(text)
