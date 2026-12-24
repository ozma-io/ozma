import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { statusToneFromAttribute } from '../src/components/views/table/status_tone.ts'

test('accepts only configured status tones, independent of the value', () => {
  assert.equal(statusToneFromAttribute('teal'), 'teal')
  assert.equal(statusToneFromAttribute('clay'), 'clay')
  assert.equal(statusToneFromAttribute('purple'), 'purple')
  assert.equal(statusToneFromAttribute('unknown'), null)
  assert.equal(statusToneFromAttribute(null), null)
})
