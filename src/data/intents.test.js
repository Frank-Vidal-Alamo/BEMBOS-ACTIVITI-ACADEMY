import assert from 'node:assert/strict'
import test from 'node:test'
import { matchVoiceIntent, rankProducts, resolveOrdinalChoice, tokenizeVoiceText } from './intents.js'

const products=[
  {id:'poor',n:'Combo A lo pobre Black'},
  {id:'churrita',n:'Combo Churrita Black'},
  {id:'extreme',n:'Combo Extrema Black'}
]

test('voice intent matching ignores accents and recognizes checkout and accessibility actions',()=>{
  assert.equal(matchVoiceIntent('Siguiente paso').id,'customization.next')
  assert.equal(matchVoiceIntent('abrir accesibilidad').id,'accessibility.open')
  assert.equal(matchVoiceIntent('quiero abrir accesibilidad').id,'accessibility.open')
  assert.equal(matchVoiceIntent('ir al menú').id,'navigation.menu')
  assert.equal(matchVoiceIntent('quiero ver el menú').id,'navigation.menu')
  assert.equal(matchVoiceIntent('entrar al menú').id,'navigation.menu')
  assert.equal(matchVoiceIntent('abre el carrito').id,'cart.open')
  assert.equal(matchVoiceIntent('llévame a locales').id,'navigation.locations')
  assert.equal(matchVoiceIntent('abre Combo Black').id,'product.open')
  assert.equal(matchVoiceIntent('usar Yape').id,'checkout.payment.wallet')
  assert.equal(matchVoiceIntent('Confirmar y pagar').id,'checkout.confirm')
  assert.equal(matchVoiceIntent('mi dirección es Av. Benavides 123').id,'checkout.address')
  assert.deepEqual(tokenizeVoiceText('Quiero el Combo A lo Pobre'),['pobre'])
})

test('product matching ranks a specific combo above shared campaign words',()=>{
  const ranked=rankProducts('A lo pobre Black',products)
  assert.equal(ranked[0].item.id,'poor')
  assert.ok(ranked[0].score>ranked[1].score)
})

test('ambiguous and fuzzy choices can be offered without selecting one arbitrarily',()=>{
  const ranked=rankProducts('Black',products)
  assert.equal(ranked.length,3)
  assert.equal(resolveOrdinalChoice('la segunda',ranked.length),1)
  assert.equal(resolveOrdinalChoice('elige 3',ranked.length),2)
  assert.equal(resolveOrdinalChoice('elige 7',ranked.length),null)
})

test('specific cart commands take priority over product and customization rules',()=>{
  assert.equal(matchVoiceIntent('Agregar una unidad a Combo Black Grande').id,'cart.increase')
  assert.equal(matchVoiceIntent('Quitar una unidad de Combo Black').id,'cart.decrease')
  assert.equal(matchVoiceIntent('Quitar del carrito Combo Black Grande').id,'cart.remove')
  assert.equal(matchVoiceIntent('Ver resumen del carrito').id,'cart.summary')
  assert.equal(matchVoiceIntent('Agregar al carrito').id,'customization.add')
  assert.equal(matchVoiceIntent('Agrega este producto al carrito',{view:'product'}).id,'customization.add')
  assert.equal(matchVoiceIntent('Quita mayonesa',{view:'product'}).id,'customization.remove')
  assert.equal(matchVoiceIntent('Quita un combo del carrito',{view:'product'}).id,'cart.remove')
  assert.equal(matchVoiceIntent('Aumentar texto').id,'accessibility.text-size')
})

test('step navigation is classified in the active view',()=>{
  for(const phrase of ['Siguiente paso','Paso siguiente','Continuar']){
    assert.equal(matchVoiceIntent(phrase,{view:'product'}).id,'customization.next')
    assert.equal(matchVoiceIntent(phrase,{view:'checkout'}).id,'checkout.next')
  }
  assert.equal(matchVoiceIntent('Paso anterior',{view:'checkout'}).id,'checkout.previous')
  assert.equal(matchVoiceIntent('Anterior',{view:'checkout'}).id,'checkout.previous')
})
