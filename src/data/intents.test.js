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
