import { z } from 'zod'

export const studioTableDensities = ['comfortable', 'compact'] as const
export type StudioTableDensity = (typeof studioTableDensities)[number]

export const studioViewNameLimit = 64
export const studioViewSearchLimit = 16384

export const studioColumnsSchema = z.array(
  z.object({
    name: z.string().min(1),
    visible: z.boolean(),
    width: z.number().positive().optional(),
  }),
)

const studioSnapshotSchema = z.object({
  columns: studioColumnsSchema,
  density: z.enum(studioTableDensities),
  sort: z
    .object({ column: z.string().min(1), ascending: z.boolean() })
    .nullable(),
  search: z.string().max(studioViewSearchLimit),
  filters: z.record(z.string(), z.json()),
})

const studioStoredViewSchema = z.object({
  name: z.string().trim().min(1).max(studioViewNameLimit),
  snapshot: studioSnapshotSchema,
})

const storageSchema = z.object({
  version: z.literal(1),
  views: z.array(z.unknown()),
})

export type StudioTableColumns = z.infer<typeof studioColumnsSchema>
export type StudioTableSnapshot = z.infer<typeof studioSnapshotSchema>
export type StudioTableView = z.infer<typeof studioStoredViewSchema>
type StudioFilters = StudioTableSnapshot['filters']
type GetStorage = () => Pick<Storage, 'getItem' | 'setItem'>

interface StudioFilterArgument {
  name: string
  canReset: boolean
}

export const studioTableViewsStorageKey = (
  instance: string,
  api: string,
  user: [issuer: string, subject: string] | number | null,
  schema: string,
  view: string,
) =>
  'ozma.studio.table-views:' +
  JSON.stringify([instance, api, user, schema, view])

export const readStudioTableViews = (
  getStorage: GetStorage,
  key: string,
): StudioTableView[] => {
  try {
    const raw = getStorage().getItem(key)
    if (raw === null) return []
    const stored = storageSchema.safeParse(JSON.parse(raw))
    if (!stored.success) return []
    const views = new Map<string, StudioTableView>()
    for (const value of stored.data.views) {
      const view = studioStoredViewSchema.safeParse(value)
      if (view.success) views.set(view.data.name, view.data)
    }
    return Array.from(views.values())
  } catch {
    return []
  }
}

export const writeStudioTableViews = (
  getStorage: GetStorage,
  key: string,
  views: StudioTableView[],
): boolean => {
  try {
    const validated = z.array(studioStoredViewSchema).safeParse(views)
    if (!validated.success) return false
    getStorage().setItem(
      key,
      JSON.stringify({ version: 1, views: validated.data }),
    )
    return true
  } catch {
    return false
  }
}

export const studioFiltersFromArguments = (
  args: Record<string, unknown>,
  filters: StudioFilterArgument[],
): StudioFilters => {
  const values: [string, z.infer<ReturnType<typeof z.json>>][] = []
  for (const { name } of filters) {
    if (!Object.hasOwn(args, name)) continue
    const value = z.json().safeParse(args[name])
    if (value.success) values.push([name, value.data])
  }
  return Object.fromEntries(values)
}

export const applyStudioFilters = (
  args: Record<string, unknown>,
  saved: StudioFilters,
  filters: StudioFilterArgument[],
  acceptsValue: (name: string, value: unknown) => boolean,
): Record<string, unknown> => {
  const values = new Map(Object.entries(args))
  for (const { name, canReset } of filters) {
    if (Object.hasOwn(saved, name)) {
      if (acceptsValue(name, saved[name])) {
        values.set(name, saved[name])
      }
    } else if (canReset) {
      values.delete(name)
    }
  }
  return Object.fromEntries(values)
}
