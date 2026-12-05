import assert from 'node:assert/strict'
import test from 'node:test'
import { repairCartKeys, replaceCartItem, restoreCartItem } from './cartItems.js'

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

test('undo merges an equivalent re-added line and sums the quantities',()=>{
  const removed={k:'combo',id:'combo',u:24,q:2,selection:{burger:'large',extras:['a','b']}}
  const readded={...removed,q:1,selection:{extras:['b','a'],burger:'large'}}
  assert.deepEqual(restoreCartItem([readded],removed),[{...readded,q:3}])
})

test('undo keeps lines with different configurations or fulfilment apart',()=>{
  const removed={k:'combo',id:'combo',u:24,q:2,selection:{burger:'large'},mode:'retiro',address:{local:'Larco'}}
  for(const distinct of [{selection:{burger:'regular'}},{address:{local:'Jockey Plaza'}},{u:26}]){
    const readded={...removed,...distinct,q:1}
    const restored=restoreCartItem([readded],removed)
    assert.equal(restored.length,2)
    assert.equal(new Set(restored.map(line=>line.k)).size,2)
    assert.deepEqual(restored[0],readded)
    assert.deepEqual({...restored[1],k:removed.k},removed)
  }
})

test('undo can merge with an equivalent line that already has a collision-safe key',()=>{
  const removed={k:'combo',id:'combo',u:24,q:2,selection:{burger:'regular'}}
  const distinct={...removed,selection:{burger:'large'}}
  const equivalent={...removed,k:'combo|edit-1',q:3}
  assert.deepEqual(restoreCartItem([distinct,equivalent],removed),[distinct,{...equivalent,q:5}])
})

test('legacy carts recover duplicate keys without losing quantities or selections',()=>{
  const regular={k:'combo',id:'combo',u:24,q:2,selection:{burger:'regular'}}
  const large={...regular,q:4,selection:{burger:'large'}}
  const restored=repairCartKeys([regular,{...regular,q:1},large])
  assert.deepEqual(restored.map(line=>[line.q,line.selection.burger]),[[3,'regular'],[4,'large']])
  assert.equal(new Set(restored.map(line=>line.k)).size,2)
})
