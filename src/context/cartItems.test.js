import assert from 'node:assert/strict'
import test from 'node:test'
import { replaceCartItem } from './cartItems.js'

test('editing replaces the original cart line and preserves its position and count',()=>{
  const original=[
    {k:'combo|regular',id:'combo',n:'Combo',u:20,q:2,o:'Regular'},
    {k:'other|regular',id:'other',n:'Otro',u:10,q:1,o:'Regular'}
  ]
  const replacement={k:'combo|large',id:'combo',n:'Combo',u:26,q:2,o:'Grande',selection:{burger:'large'},mode:'delivery'}
  const result=replaceCartItem(original,'combo|regular',replacement,'combo|large|edit-1')

  assert.equal(result.found,true)
  assert.equal(result.cart.length,2)
  assert.deepEqual(result.cart[0],replacement)
  assert.equal(result.cart[1],original[1])
})

test('editing into a key collision chooses a unique fallback key',()=>{
  const original=[
    {k:'combo|regular',id:'combo',n:'Combo',u:20,q:1,o:'Regular'},
    {k:'combo|large',id:'combo',n:'Combo',u:26,q:1,o:'Grande'},
    {k:'combo|large|edit-1',id:'combo',n:'Combo',u:26,q:1,o:'Grande anterior'}
  ]
  const result=replaceCartItem(original,'combo|regular',original[1],'combo|large|edit-1')

  assert.equal(result.cart.length,3)
  assert.equal(result.cart[0].k,'combo|large|edit-1-1')
  assert.equal(result.cart[1].k,'combo|large')
  assert.equal(result.cart[2].k,'combo|large|edit-1')
})

test('editing a cart line that no longer exists does not change the cart',()=>{
  const original=[{k:'combo|regular',id:'combo'}]
  const result=replaceCartItem(original,'missing',{},'fallback')

  assert.equal(result.found,false)
  assert.equal(result.cart,original)
})
