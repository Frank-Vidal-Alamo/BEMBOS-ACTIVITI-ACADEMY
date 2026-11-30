import assert from 'node:assert/strict'
import test from 'node:test'
import { formatCardNumber, isValidCardNumber, isValidEmail, isValidExpiry, isValidSecurityCode } from './checkoutValidation.js'

test('checkout validates email and card digits without accepting malformed values',()=>{
  assert.equal(isValidEmail('cliente@example.com'),true)
  assert.equal(isValidEmail('cliente@'),false)
  assert.equal(isValidCardNumber('4111 1111 1111 1111'),true)
  assert.equal(isValidCardNumber('4111 1111 1111 1112'),false)
  assert.equal(formatCardNumber('4111111111111111'),'4111 1111 1111 1111')
})

test('checkout expiry and security code must be valid at payment time',()=>{
  const now=new Date(2026,10,29)
  assert.equal(isValidExpiry('11/26',now),true)
  assert.equal(isValidExpiry('10/26',now),false)
  assert.equal(isValidExpiry('13/30',now),false)
  assert.equal(isValidSecurityCode('123'),true)
  assert.equal(isValidSecurityCode('12'),false)
})
