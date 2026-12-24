import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { visibleBlocks } from '../src/components/views/form/visible_blocks.ts'

const field = (name) => ({ type: 'element', size: 12, element: { name } })
const shown = (hidden) => (element) => !hidden.includes(element.name)

test('drops a card whose fields are all hidden for the row', () => {
  const blocks = [
    {
      type: 'section_with_sub_blocks',
      size: 4,
      subBlocks: [
        { hasCard: true, title: 'Название', content: [field('name')] },
        { hasCard: true, title: 'Финансы', content: [field('price')] },
      ],
    },
  ]
  const [block] = visibleBlocks(blocks, shown(['price']))
  assert.equal(block.hasNoContent, false)
  assert.deepEqual(
    block.subBlocks.map((s) => s.title),
    ['Название'],
  )
})

test('hides a whole block when nothing in it is visible, keeping positions', () => {
  const blocks = [
    { type: 'section', size: 4, content: [field('a')] },
    {
      type: 'section_with_sub_blocks',
      size: 4,
      subBlocks: [{ hasCard: true, title: 'Набор', content: [field('b')] }],
    },
    { type: 'section', size: 4, content: [field('c')] },
  ]
  const result = visibleBlocks(blocks, shown(['b', 'c']))
  assert.equal(result.length, 3)
  assert.equal(result[0].hasNoContent, false)
  assert.equal(result[1].hasNoContent, true)
  assert.equal(result[2].hasNoContent, true)
})

test('prunes nested inset and split sections', () => {
  const blocks = [
    {
      type: 'section_with_sub_blocks',
      size: 12,
      subBlocks: [
        {
          hasCard: true,
          content: [
            field('a'),
            { type: 'section', size: 12, inset: true, content: [field('b')] },
          ],
        },
      ],
    },
  ]
  const [block] = visibleBlocks(blocks, shown(['b']))
  assert.equal(block.subBlocks[0].content.length, 1)
  assert.equal(block.subBlocks[0].content[0].element.name, 'a')
})

test('keeps everything when all fields are visible', () => {
  const blocks = [{ type: 'section', size: 12, content: [field('a')] }]
  assert.deepEqual(
    visibleBlocks(blocks, () => true),
    [{ type: 'section', size: 12, content: [field('a')], hasNoContent: false }],
  )
})
