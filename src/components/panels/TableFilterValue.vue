<template>
  <span>{{ text }}</span>
</template>

<script lang="ts">
import { toNative, Component, Prop, Watch } from 'vue-facing-decorator'
import BaseEntriesView from '@/components/BaseEntriesView'
import type { EntriesRef } from '@/state/entries'

@Component
export class TableFilterValue extends BaseEntriesView {
  @Prop({ required: true }) value!: number | number[]
  @Prop({ type: Object, required: true }) entries!: EntriesRef

  private labels: Record<string, string> = {}
  private requestVersion = 0

  get requestKey(): string {
    return JSON.stringify([this.entries, this.value])
  }

  get text(): string {
    const values = Array.isArray(this.value) ? this.value : [this.value]
    return values.map((id) => this.labels[id] ?? String(id)).join(', ')
  }

  @Watch('requestKey', { immediate: true })
  async loadLabels() {
    const version = ++this.requestVersion
    this.labels = {}
    const ids = Array.isArray(this.value) ? this.value : [this.value]
    if (!ids.length) return
    try {
      const labels = await this.fetchEntriesByIds(this.entries, ids)
      if (version === this.requestVersion) this.labels = labels
    } catch (error) {
      console.error('Failed to load filter labels', error)
    }
  }

  protected onEntriesReset() {
    void this.loadLabels()
  }
}

export default toNative(TableFilterValue)
</script>
