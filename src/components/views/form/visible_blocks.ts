import type { GridElement, IGridSubBlock } from '@/components/form/FormGrid.vue'

const pruneContent = <T>(
  content: GridElement<T>[],
  isVisible: (element: T) => boolean,
): GridElement<T>[] =>
  content.flatMap((item): GridElement<T>[] => {
    if (item.type === 'element') return isVisible(item.element) ? [item] : []
    if (item.type === 'section') {
      const inner = pruneContent(item.content, isVisible)
      return inner.length > 0 ? [{ ...item, content: inner }] : []
    }
    const subBlocks = pruneSubBlocks(item.subBlocks, isVisible)
    return subBlocks.length > 0 ? [{ ...item, subBlocks }] : []
  })

const pruneSubBlocks = <T>(
  subBlocks: IGridSubBlock<T>[],
  isVisible: (element: T) => boolean,
): IGridSubBlock<T>[] =>
  subBlocks.flatMap((subBlock) => {
    const content = pruneContent(subBlock.content, isVisible)
    return content.length > 0 ? [{ ...subBlock, content }] : []
  })

/**
 * Drops the fields a row hides through a row-dependent `visible`, then the cards and
 * sections left empty. Top-level blocks keep their positions (outline and resize keys
 * are indexes) and are only marked `hasNoContent`, which hides them.
 */
export const visibleBlocks = <T>(
  blocks: GridElement<T>[],
  isVisible: (element: T) => boolean,
): GridElement<T>[] =>
  blocks.map((block) => {
    if (block.type === 'element' || block.hasNoContent) return block
    if (block.type === 'section') {
      const content = pruneContent(block.content, isVisible)
      return { ...block, content, hasNoContent: content.length === 0 }
    }
    const subBlocks = pruneSubBlocks(block.subBlocks, isVisible)
    return { ...block, subBlocks, hasNoContent: subBlocks.length === 0 }
  })
