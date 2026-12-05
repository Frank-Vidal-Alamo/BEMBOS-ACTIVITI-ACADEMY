import assert from 'node:assert/strict'
import test from 'node:test'
import { advanceConversation } from './conversation.js'

const turn=(text,draft=null,options)=>advanceConversation(draft,text,options)
const ready='Quiero dos combos A lo pobre con hamburguesas medianas, papas grandes e Inca Kola Zero en ambos'

test('interpreta cantidad, preferencias compuestas y precio real',()=>{
  const {draft}=turn(ready)
  assert.equal(draft.phase,'review')
  assert.equal(draft.product.id,'b3')
  assert.equal(draft.quantity,2)
  assert.deepEqual(draft.selection,{burger:'medium',fries:'large',drink:'zero'})
  assert.equal(draft.total,41.8)
})

test('conserva respuestas sucesivas y solicita la distribución de una bebida',()=>{
  let result=turn('Quisiera dos combos A lo pobre')
  assert.equal(result.draft.question.key,'burger')
  result=turn('Mediana',result.draft)
  assert.equal(result.draft.question.key,'fries')
  result=turn('Grandes',result.draft)
  assert.equal(result.draft.question.key,'drink')
  result=turn('Inca Kola Zero',result.draft)
  assert.equal(result.draft.phase,'distribution')
  result=turn('En ambos',result.draft)
  assert.equal(result.draft.phase,'review')
  assert.equal(result.add,undefined)
})

test('corrige solo los campos pedidos y actualiza el precio',()=>{
  const initial=turn(ready).draft
  const changed=turn('Mejor tres',initial).draft
  const final=turn('Cambia las papas por medianas',changed).draft
  assert.equal(final.quantity,3)
  assert.deepEqual(final.selection,{burger:'medium',fries:'medium',drink:'zero'})
  assert.equal(final.total,56.7)
  assert.equal(initial.total,41.8)
})

test('la confirmación solo emite una adición para un resumen completo',()=>{
  assert.equal(turn('Sí').add,undefined)
  const first=turn('Confirma',turn(ready).draft)
  assert.equal(first.draft,null)
  assert.equal(first.add.product.id,'b3')
  assert.deepEqual(first.add.options.selection,{burger:'medium',fries:'large',drink:'zero',sauces:[],extras:[]})
  assert.equal(first.add.options.q,2)
  assert.equal(first.add.options.u,20.9)
  assert.equal(turn('Confirma',first.draft).add,undefined)
  assert.equal(turn('Sí',turn('Quiero un combo A lo pobre').draft).add,undefined)
})

test('una exclusión opcional no agrega el ingrediente ni se confunde con un extra',()=>{
  const {draft}=turn(ready+' con queso extra pero sin mayonesa y ketchup')
  assert.equal(draft.phase,'review')
  assert.deepEqual(draft.selection.extras,['cheese'])
  assert.deepEqual(draft.selection.sauces,[])
  const declined=turn('No quiero mayonesa',turn(ready+' con mayonesa').draft)
  assert.deepEqual(declined.draft.selection.sauces,[])
  const baseIngredient=turn('Quiero un combo Queso Tocino Black sin queso')
  assert.match(baseIngredient.message,/ingrediente base/i)
  assert.equal(turn('sí',baseIngredient.draft).add,undefined)
})

test('opciones inexistentes y exclusiones no editables impiden confirmar',()=>{
  const invalid=turn(ready+' sin cebolla')
  assert.equal(invalid.error,true)
  assert.match(invalid.message,/cebolla/)
  assert.equal(turn('confirmar',invalid.draft).add,undefined)
  const corrected=turn('Ignora esa petición',invalid.draft)
  assert.equal(corrected.draft.phase,'review')
  const conflicting=turn('Cambia a agua y gaseosa',corrected.draft)
  assert.equal(conflicting.error,true)
  assert.equal(turn('sí',conflicting.draft).add,undefined)
})

test('resuelve nombres exactos y plurales y pide aclaración para un combo genérico',()=>{
  const exact=turn('Quisiera tres hamburguesas clásicas')
  assert.equal(exact.draft.product.id,'h1')
  assert.equal(exact.draft.quantity,3)
  const ambiguous=turn('Dame un combo con papas grandes')
  assert.equal(ambiguous.draft.phase,'product')
  const selected=turn('La segunda',ambiguous.draft)
  assert.equal(selected.draft.product.id,ambiguous.draft.choices[1].id)
  assert.equal(selected.draft.selection.fries,'large')
  assert.equal(turn('Dame un xzqtrpxzq').add,undefined)
})

test('consultar precio y cancelar no emiten operaciones comerciales',()=>{
  const price=turn('¿Cuánto cuesta el Combo A lo pobre Black?')
  assert.match(price.message,/13\.90/)
  assert.equal(price.draft,null)
  const active=turn(ready).draft
  assert.equal(turn('¿Cuánto cuesta?',active).draft,active)
  const cancelled=turn('Cancela',active)
  assert.equal(cancelled.draft,null)
  assert.equal(cancelled.add,undefined)
})

test('rechaza cantidades inválidas y pide una preferencia cuando se cambia de bebida',()=>{
  const invalid=turn('Quiero 0 combos A lo pobre')
  assert.equal(invalid.error,true)
  for(const phrase of ['Quiero -2 combos A lo pobre','Quiero 2,5 combos A lo pobre']){
    assert.equal(turn(phrase).error,true)
  }
  const invalidCorrection=turn('Mejor 2.5',turn(ready).draft)
  assert.equal(turn('sí',invalidCorrection.draft).add,undefined)
  const result=turn('Prefiero otra bebida',turn(ready).draft)
  assert.equal(result.draft.question.key,'drink')
  assert.equal(turn('sí',result.draft).add,undefined)
})

test('recomienda productos reales por presupuesto y permite elegir el resultado',()=>{
  const {draft,message}=turn('Tengo 15 soles, ¿qué me recomiendas?')
  assert.match(message,/precio base/i)
  assert.ok(draft.choices.every(product=>product.p<=15))
  assert.deepEqual(draft.choices.map(p=>p.p),draft.choices.map(p=>p.p).sort((a,b)=>a-b))
  assert.equal(turn('la primera',draft).draft.product.id,draft.choices[0].id)
})

test('una bebida no completa el tamaño pendiente y los sabores inventados requieren aclaración',()=>{
  const start=turn('Quiero dos combos A lo pobre').draft
  const drink=turn('Gaseosa normal',start)
  assert.equal(drink.draft.selection.burger,undefined)
  assert.equal(turn('para todos',drink.draft).draft.question.key,'burger')
  for(const phrase of ['Gaseosa de naranja','Agua saborizada','Inca Kola normal','Coca Cola Zero','Pepsi sin azúcar','Agua o Fanta']){
    assert.equal(turn(phrase,start).error,true)
  }
  const extra=turn('Hamburguesa grande con tocino',start)
  assert.equal(extra.draft.selection.extras,undefined)
  assert.equal(extra.error,true)
})

test('la aclaración admite reemplazar una salsa inválida y elegir un nombre fuera de la lista',()=>{
  const invalid=turn(ready+' con salsa BBQ').draft
  const corrected=turn('Con ketchup',invalid)
  assert.equal(corrected.draft.phase,'review')
  assert.deepEqual(corrected.draft.selection.sauces,['ketchup'])
  const removed=turn('Elimina el ají',turn(ready+' con ají').draft)
  assert.equal(removed.draft.phase,'review')
  assert.deepEqual(removed.draft.selection.sauces,[])
  const choices=turn('Quiero un combo').draft
  assert.equal(turn('Combo Clásica',choices).draft.product.id,'c1')
})

test('corregir el límite de extras conserva los elegidos y otras aclaraciones',()=>{
  const initial=turn(ready+' con salsa BBQ y queso extra y tocino extra y huevo extra').draft
  const corrected=turn('Quita huevo extra',initial).draft
  assert.equal(corrected.phase,'clarify')
  assert.deepEqual(corrected.selection.extras,['cheese','bacon'])
  assert.equal(turn('Confirma',corrected).add,undefined)
  const finished=turn('Con ketchup',corrected).draft
  assert.equal(finished.phase,'review')
  assert.deepEqual(turn('Sí',finished).add.options.selection.extras,['cheese','bacon'])
})

test('un número de comensales no sustituye al presupuesto',()=>{
  const {draft}=turn('Recomiéndame un combo hasta 30 para 2')
  assert.ok(draft.choices.length>0)
  assert.ok(draft.choices.every(product=>product.p<=30&&product.t==='2'))
})

test('corrige la cantidad en respuesta corta y permite cambiar de combo conservando preferencias',()=>{
  const waiting=turn('Corrige la cantidad',turn(ready).draft).draft
  const adjusted=turn('Tres',waiting).draft
  assert.equal(adjusted.quantity,3)
  assert.equal(adjusted.phase,'review')
  const alternatives=turn('No, quiero el otro combo',adjusted).draft
  assert.equal(alternatives.phase,'product')
  assert.ok(alternatives.choices.every(option=>option.id!==adjusted.product.id))
  const switched=turn('La primera',alternatives).draft
  assert.notEqual(switched.product.id,adjusted.product.id)
  assert.deepEqual(switched.selection,adjusted.selection)
})
