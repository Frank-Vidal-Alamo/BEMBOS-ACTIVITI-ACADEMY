import { norm } from './products.js'

const NEXT_STEP=/^(siguiente|paso siguiente|continuar|avanzar)(?:\s+paso)?$/
const PREVIOUS_STEP=/^(anterior|paso anterior|volver un paso)$/

export const VOICE_INTENTS=[
  {id:'navigation.home',scope:'navigation',pattern:/^(?:(?:quiero|por favor|puedes)\s+)?(?:(?:ir|ve|llevarme|llevame|entrar|entra|navegar|navega|abrir|abre|ver|muestrame)\s+(?:(?:a|al|la|el)\s+)?)?(inicio|pagina principal|home)$/},
  {id:'navigation.menu',scope:'navigation',pattern:/^(?:(?:quiero|por favor|puedes)\s+)?(?:(?:ir|ve|llevarme|llevame|entrar|entra|navegar|navega|abrir|abre|ver|muestrame)\s+(?:(?:a|al|la|el)\s+)?)?(menu|carta)(?:\s+principal)?$/},
  {id:'navigation.promotions',scope:'navigation',pattern:/^(?:(?:quiero|por favor|puedes)\s+)?(?:(?:ir|ve|llevarme|llevame|entrar|entra|navegar|navega|abrir|abre|ver|muestrame)\s+(?:(?:a|al|la|el)\s+)?)?(promos?|promociones)( exclusivas)?$/},
  {id:'navigation.locations',scope:'navigation',pattern:/^(?:(?:quiero|por favor|puedes)\s+)?(?:(?:ir|ve|llevarme|llevame|entrar|entra|navegar|navega|abrir|abre|ver|muestrame)\s+(?:(?:a|al|la|el|los|las)\s+)?)?(local|locales|sucursal|sucursales|restaurante|restaurantes)$/},
  {id:'navigation.login',scope:'navigation',pattern:/^(iniciar sesion|inicia sesion|login|ingresar|ir a iniciar sesion|abrir mi cuenta)$/},
  {id:'accessibility.open',scope:'accessibility',pattern:/^(?:(?:quiero|por favor)\s+)?(?:(?:abrir|abre|ver|ir a|ve a)\s+)?accesibilidad$/},
  {id:'cart.open',scope:'cart',pattern:/^(?:(?:quiero|por favor|puedes)\s+)?(?:(?:ir|ve|llevarme|llevame|abrir|abre|ver|mostrar)\s+(?:(?:a|al|el)\s+)?)?(?:mi\s+)?carrito$/},
  {id:'cart.summary',scope:'cart',pattern:/^(?:(?:ver|mostrar|dime|cual es)\s+(?:el\s+)?)?(?:resumen (?:del )?carrito|total del carrito)$/},
  {id:'accessibility.text-size',scope:'accessibility',pattern:/aumentar texto|texto mas grande|\d{3}%? texto/},
  {id:'cart.increase',scope:'cart',pattern:/^(?:aumentar|aumenta|sumar|agregar una unidad a)\s+(.+)$/},
  {id:'cart.decrease',scope:'cart',pattern:/^(?:disminuir|disminuye|restar|quitar una unidad (?:a|de))\s+(.+)$/},
  {id:'cart.remove',scope:'cart',pattern:/^(?:(?:quitar|quita) del carrito|eliminar|elimina|quita)\s+(.+)$/},
  {id:'customization.add',scope:'customization',pattern:/^(?:confirmar\s+)?(?:agregar|agrega|anadir|anade)(?:\s+(?:este|el|mi) (?:producto|combo))?(?:\s+(?:al carrito|al pedido))?$|^confirmar\s+(?:carrito|pedido)$/},
  {id:'product.search',scope:'catalog',pattern:/^(buscar|busca|encuentra)\s+.+/},
  {id:'product.open',scope:'catalog',pattern:/^(agregar|agrega|anadir|anade|pon|personalizar|configurar|quiero|me gustaria|elige|selecciona|escoge|abre|abrir|muestrame|ver)\s+.+/},
  {id:'customization.size',scope:'customization',pattern:/\b(regular|mediana|mediano|grande)\b/},
  {id:'customization.next',scope:'customization',pattern:NEXT_STEP},
  {id:'customization.previous',scope:'customization',pattern:PREVIOUS_STEP},
  {id:'customization.options',scope:'customization',pattern:/opciones|repite|que puedo elegir|lista de opciones/},
  {id:'customization.remove',scope:'customization',pattern:/^(quita|quitar|retirar|sin)\s+.+/},
  {id:'cart.coupon',scope:'cart',pattern:/^(aplicar|aplica|usa|usar|poner)\s+cupon\s+[a-z0-9]+$/},
  {id:'cart.checkout',scope:'cart',pattern:/^(ir a pagar|completar compra|pagar|continuar al pago)$/},
  {id:'cart.undo',scope:'cart',pattern:/^(deshacer|recuperar ultimo)$/},
  {id:'cart.edit',scope:'cart',pattern:/^(editar|edita)\s+(producto|item|articulo)?\s*\d*$/},
  {id:'checkout.previous',scope:'checkout',pattern:/^(anterior|paso anterior|volver un paso|volver a envio|volver al pedido)$/},
  {id:'checkout.next',scope:'checkout',pattern:NEXT_STEP},
  {id:'checkout.payment.card',scope:'checkout',pattern:/^(?:(?:pagar|elegir|usar)\s+(?:con\s+)?)?tarjeta(?: de (?:credito|debito))?$/},
  {id:'checkout.payment.wallet',scope:'checkout',pattern:/^(?:(?:pagar|elegir|usar)\s+(?:con\s+)?)?(yape|plin)$/},
  {id:'checkout.payment.cash',scope:'checkout',pattern:/^(?:(?:pagar|elegir|usar)\s+(?:en\s+)?|pago\s+)?efectivo$|^contra entrega$/},
  {id:'checkout.location',scope:'checkout',pattern:/^(mi ubicacion|usar mi ubicacion actual|buscar direccion|cambiar direccion)$/},
  {id:'checkout.address',scope:'checkout',pattern:/^(mi )?direccion( es)?\s+.+/},
  {id:'checkout.email',scope:'checkout',pattern:/^(mi )?correo( electronico)?( es)?\s+.+/},
  {id:'checkout.confirm',scope:'checkout',pattern:/^(confirmar y pagar|confirmar pago|confirmar compra)$/},
  {id:'tracking.status',scope:'tracking',pattern:/(estado|seguimiento|situacion).*(pedido)|(pedido|orden).*(estado|seguimiento)/},
  {id:'accessibility.reader.on',scope:'accessibility',pattern:/^(activar|encender)\s+(lectura|lectura asistida)$/},
  {id:'accessibility.reader.off',scope:'accessibility',pattern:/^(desactivar|apagar)\s+(lectura|lectura asistida)$/},
  {id:'accessibility.high-contrast',scope:'accessibility',pattern:/alto contraste/},
  {id:'accessibility.color-vision',scope:'accessibility',pattern:/protanopia|deuteranopia|tritanopia|daltonismo/},
  {id:'accessibility.letter-spacing',scope:'accessibility',pattern:/espaciado (de )?texto/}
]

const STOP_WORDS=new Set(['a','al','algo','con','de','del','el','en','es','la','las','lo','los','mi','por','para','quiero','una','un','y','ver','abrir','elegir','elige','comprar','compra','combo','combos','hamburguesa','hamburguesas','producto','productos'])

export function normalizeVoiceText(value){
  return norm(String(value||'')).replace(/[^\p{L}\p{N}\s]/gu,' ').replace(/\s+/g,' ').trim()
}

export function tokenizeVoiceText(value,{removeStopWords=true}={}){
  const tokens=normalizeVoiceText(value).split(' ').filter(token=>token.length>1)
  return removeStopWords?tokens.filter(token=>!STOP_WORDS.has(token)):tokens
}

export function matchVoiceIntent(value,{view}={}){
  const normalized=normalizeVoiceText(value)
  if(view==='product'&&/^quita\s/.test(normalized)&&!/\bdel carrito\b/.test(normalized)){
    return VOICE_INTENTS.find(intent=>intent.id==='customization.remove')
  }
  const contextual=view==='checkout'
    ? VOICE_INTENTS.find(intent=>intent.scope==='checkout'&&intent.pattern.test(normalized))
    : null
  return contextual||VOICE_INTENTS.find(intent=>intent.pattern.test(normalized))||null
}

export function levenshteinDistance(first,second){
  const a=String(first),b=String(second)
  if(a===b)return 0
  if(!a.length)return b.length
  if(!b.length)return a.length
  let previous=Array.from({length:b.length+1},(_,index)=>index)
  for(let row=1;row<=a.length;row++){
    const current=[row]
    for(let column=1;column<=b.length;column++){
      const cost=a[row-1]===b[column-1]?0:1
      current[column]=Math.min(current[column-1]+1,previous[column]+1,previous[column-1]+cost)
    }
    previous=current
  }
  return previous[b.length]
}

function tokenSimilarity(first,second){
  if(first===second)return 1
  if(first.startsWith(second)||second.startsWith(first))return Math.min(first.length,second.length)/Math.max(first.length,second.length)
  const length=Math.max(first.length,second.length)
  return 1-levenshteinDistance(first,second)/length
}

export function rankProducts(query,products,threshold=0.3){
  const queryTokens=tokenizeVoiceText(query)
  if(!queryTokens.length)return []
  return products.map(product=>{
    const productTokens=tokenizeVoiceText(product.n,{removeStopWords:false})
    const score=queryTokens.reduce((sum,token)=>{
      const best=productTokens.reduce((value,candidate)=>Math.max(value,tokenSimilarity(token,candidate)),0)
      return sum+best
    },0)/queryTokens.length
    return {item:product,score:Number(score.toFixed(3))}
  }).filter(result=>result.score>=threshold).sort((first,second)=>second.score-first.score)
}

export function resolveOrdinalChoice(value,count){
  const normalized=normalizeVoiceText(value)
  const ordinals={primera:0,primero:0,primer:0,segunda:1,segundo:1,tercera:2,tercero:2,cuarta:3,cuarto:3,quinta:4,quinto:4,sexta:5,sexto:5}
  const match=normalized.match(/\b(primera|primero|primer|segunda|segundo|tercera|tercero|cuarta|cuarto|quinta|quinto|sexta|sexto|[1-9])\b/)
  if(!match)return null
  const choice=/^\d$/.test(match[1])?Number(match[1])-1:ordinals[match[1]]
  return choice>=0&&choice<count?choice:null
}
