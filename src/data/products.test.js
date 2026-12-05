import assert from 'node:assert/strict'
import test from 'node:test'
import { money } from './products.js'

test('formatted sol prices keep the currency and amount together',()=>{
  assert.equal(money(17.9),'S/\u00a017.90')
})
