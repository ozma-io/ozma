import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { attrToPopup } from '../src/popup.ts'

// Ссылкой считаем любой объект с полем action, остальное – не ссылка.
const parseLink = (raw) =>
  raw && typeof raw === 'object' && 'action' in raw
    ? { type: 'action', ...raw }
    : null

const link = { action: { schema: 'crm', name: 'x' }, args: { id: 1 } }

test('parses title, fields, sections and buttons', () => {
  const popup = attrToPopup(
    {
      title: 'Перенести запись',
      subtitle: 'Иванов Иван',
      fields: [{ label: 'Сейчас', value: '24.12 18:30' }],
      sections: [
        {
          title: 'пт, 25 декабря',
          items: [{ label: '18:00', hint: 'Иванова', link }],
        },
      ],
      buttons: [{ label: 'Отмена', variant: 'outline-danger', link }],
    },
    parseLink,
  )
  assert.equal(popup.title, 'Перенести запись')
  assert.equal(popup.subtitle, 'Иванов Иван')
  assert.deepEqual(popup.fields, [{ label: 'Сейчас', value: '24.12 18:30' }])
  assert.equal(popup.sections.length, 1)
  assert.deepEqual(popup.sections[0].items[0], {
    label: '18:00',
    hint: 'Иванова',
    variant: 'outline-primary',
    link: { type: 'action', ...link },
  })
  assert.equal(popup.buttons[0].variant, 'outline-danger')
})

test('drops items without a label or a link and sections left empty', () => {
  const popup = attrToPopup(
    {
      title: 'Слоты',
      sections: [
        { title: 'пусто', items: [{ label: 'без ссылки' }, { link }] },
        { title: 'есть', items: [{ label: '19:00', link }] },
      ],
    },
    parseLink,
  )
  assert.deepEqual(
    popup.sections.map((s) => s.title),
    ['есть'],
  )
})

test('turns numbers and nulls in fields into text and skips empty values', () => {
  const popup = attrToPopup(
    {
      title: 'Т',
      fields: [
        { label: 'Сумма', value: 1500 },
        { label: 'Пусто', value: null },
      ],
    },
    parseLink,
  )
  assert.deepEqual(popup.fields, [{ label: 'Сумма', value: '1500' }])
})

test('keeps the empty text when there is nothing to choose', () => {
  const popup = attrToPopup(
    { title: 'Слоты', sections: [], empty: 'Свободных нет' },
    parseLink,
  )
  assert.equal(popup.empty, 'Свободных нет')
  assert.deepEqual(popup.sections, [])
})

test('returns null for anything without a title', () => {
  assert.equal(attrToPopup(null, parseLink), null)
  assert.equal(attrToPopup('text', parseLink), null)
  assert.equal(attrToPopup({ fields: [] }, parseLink), null)
})
