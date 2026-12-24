<template>
  <span class="array-reference-text">
    <span
      v-for="item in items"
      :key="item.id"
      :class="['array-reference-chip', 'option', { pending: item.pending }]"
      >{{ item.name }}</span
    >
  </span>
</template>

<script lang="ts">
import { toNative, Component, Prop, Watch } from 'vue-facing-decorator'
import type { IEntityRef } from '@ozma-io/ozmadb-js/client'

import BaseEntriesView from '@/components/BaseEntriesView'
import type { EntriesRef } from '@/state/entries'
import type { IQuery } from '@/state/query'

// Сервер не отдаёт названия для массива ссылок, поэтому в ячейке таблицы подгружаем их сами,
// тем же способом, что и выпадающий список.
@Component
class ArrayReferenceText extends BaseEntriesView {
  @Prop({ type: Array, required: true }) ids!: number[]
  @Prop({ type: Object, required: true }) referenceEntity!: IEntityRef
  @Prop({ type: Object, default: null }) optionsView!: IQuery | null

  get entriesRef(): EntriesRef {
    return this.optionsView
      ? {
          fetchBy: 'options_view',
          optionsView: this.optionsView,
          referencedTo: this.referenceEntity,
        }
      : { fetchBy: 'entity', entity: this.referenceEntity }
  }

  get items() {
    const names = this.currentEntries?.entries ?? {}
    return this.ids.map((id) => {
      const name = names[id]
      return {
        id,
        name: name === undefined ? String(id) : name,
        pending: name === undefined,
      }
    })
  }

  @Watch('ids', { immediate: true, deep: true })
  loadNames() {
    if (this.ids.length > 0)
      void this.fetchEntriesByIds(this.entriesRef, this.ids)
  }

  protected onEntriesReset() {
    this.loadNames()
  }
}

export default toNative(ArrayReferenceText)
</script>

<style lang="scss" scoped>
.array-reference-text {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 0.25rem;
}

.array-reference-chip {
  border-radius: 0.5rem;
  padding: 0 0.4rem;
  white-space: nowrap;

  &.pending {
    opacity: 0.5;
  }
}
</style>
