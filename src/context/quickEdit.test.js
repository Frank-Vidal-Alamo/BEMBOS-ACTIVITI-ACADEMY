import { test } from 'node:test'
import assert from 'node:assert/strict'
import { P } from '../data/products.js'
import { configurationSteps } from '../data/productConfiguration.js'
import { cartAvailability, configurationAvailability, optionUnavailable, pickupFor, productUnavailable } from '../data/availability.js'
import { openLineDraft, editLine } from './quickEdit.js'

const product=P.find(item=>item.id==='b3')
const source={k:'original',id:product.id,n:product.n,q:2,u:20.9,o:'A lo pobre Mediana, Papa Grande, Inca Kola Zero personal',
  selection:{burger:'medium',fries:'large',drink:'zero',sauces:[],extras:[]},mode:'retiro',address:pickupFor('2138')}
const gardenias=pickupFor('2104'),fontana=pickupFor('2138')

test('una edición conserva selección y cantidad, cambia el precio y reemplaza la misma posición',()=>{
  const cart=[source,{...source,k:'otro',id:'b1'}]
  const draft=openLineDraft(product,source)
  const result=editLine(cart,source,product,{...draft.selection,fries:'medium'},draft.quantity,fontana)
  assert.equal(result.ok,true)
  assert.equal(result.cart.length,2)
  assert.equal(result.cart[0].q,2)
  assert.equal(result.cart[0].u,18.9)
  assert.deepEqual(result.cart[0].selection,{...source.selection,fries:'medium'})
  assert.equal(result.cart[0].address,source.address)
  assert.equal(result.cart[1],cart[1])
})

test('el borrador puede descartarse y un guardado inválido no modifica el carrito',()=>{
  const cart=[source]
  const draft=openLineDraft(product,source)
  draft.selection.sauces.push('aji')
  assert.deepEqual(source.selection.sauces,[])
  assert.equal(editLine(cart,source,product,draft.selection,0,fontana).cart,cart)
  assert.equal(editLine(cart,source,product,{...draft.selection,burger:''},1,fontana).cart,cart)
  assert.equal(editLine(cart,source,product,draft.selection,2,gardenias).cart,cart)
  assert.equal(editLine([],source,product,draft.selection,2,fontana).ok,false)
})

test('una configuración equivalente existente no duplica claves ni modifica otra línea',()=>{
  const draft=openLineDraft(product,source)
  const first=editLine([source],source,product,{...draft.selection,fries:'medium'},3,fontana)
  const other={...first.cart[0],q:4}
  const result=editLine([source,other],source,product,first.cart[0].selection,3,fontana)
  assert.equal(result.ok,true)
  assert.equal(result.cart.length,2)
  assert.equal(result.cart[1],other)
  assert.equal(new Set(result.cart.map(line=>line.k)).size,2)
})

test('Las Gardenias restringe Papa Grande y otro local la recupera sin reescribir el carrito',()=>{
  const cart=[source]
  assert.equal(optionUnavailable(gardenias,product.id,'fries','large'),true)
  assert.equal(optionUnavailable(fontana,product.id,'fries','large'),false)
  assert.equal(productUnavailable(gardenias,'x2'),true)
  const issues=configurationAvailability(gardenias,product,source.selection)
  assert.equal(issues[0].label,'Papa Grande')
  assert.deepEqual(issues[0].alternatives.map(option=>option.id),['regular','medium'])
  assert.deepEqual(cartAvailability(cart,gardenias).map(issue=>issue.line.k),['original'])
  assert.equal(cartAvailability(cart,fontana).length,0)
  assert.equal(cart[0].selection.fries,'large')
})

test('las líneas antiguas recuperan sus etiquetas y un cambio de local las vuelve a evaluar',()=>{
  const legacy={...source,selection:undefined}
  assert.equal(configurationSteps(product).length,5)
  assert.equal(openLineDraft(product,legacy).selection.fries,'large')
  assert.equal(cartAvailability([legacy],{type:'retiro',local:'Las Gardenias'}).length,1)
  assert.equal(cartAvailability([legacy],{type:'delivery',text:'Calle de prueba 100'}).length,0)
})
