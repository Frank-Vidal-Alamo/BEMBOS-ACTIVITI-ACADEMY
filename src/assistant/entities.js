import { normalizeVoiceText, rankProducts } from '../data/intents.js'
import { CATS } from '../data/products.js'

const NUMBERS=['cero','uno','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez',
  'once','doce','trece','catorce','quince','dieciseis','diecisiete','dieciocho','diecinueve','veinte']
const NUMBER='(?:un par(?: de)?|\\d+|'+[...NUMBERS,'una','un'].join('|')+')'
const QUANTITY_START=new RegExp('^('+NUMBER+')(?=\\s|$)')
const QUANTITY_UNITS=new RegExp('\\b('+NUMBER+')\\s+unidades?\\b')
const QUANTITY_CORRECTION=new RegExp('^(?:mejor|pon|deja|cambia (?:la )?cantidad(?: a)?|corrige (?:la )?cantidad(?: a)?)\\s+('+NUMBER+')(?:\\s+unidades?)?$')
const COMMAND_START=/^(?:por favor\s+)?(?:quiero|quisiera|dame|me gustaria|prepara(?:me)?|arma(?:me)?|pide|pedir)\s+/
const PREFERENCE_BOUNDARY=/\s+(?=con\s+|sin\s+|excepto\s+|pero\s+)/
const SIZE=/\b(regular(?:es)?|normal(?:es)?|median[oa]s?|grandes?|agrandad[oa]s?)\b/
const SHARED=/\b(?:en ambos|para ambos|para todos|en todos|en cada (?:combo|pedido|uno)|para cada (?:combo|uno)|la misma para todos)\b/

export const productText=value=>normalizeVoiceText(value)
  .replace(/\bcombos\b/g,'combo')
  .replace(/\bhamburguesas\b/g,'hamburguesa')
  .replace(/\bclasicas\b/g,'clasica')

const toQuantity=value=>/^\d+$/.test(value)?Number(value)
  :/^(?:un|una)$/.test(value)?1
    :value.startsWith('un par')?2:NUMBERS.indexOf(value)

export function orderRequest(text){
  if(!COMMAND_START.test(text))return null
  const body=text.replace(COMMAND_START,'')
  const head=body.match(QUANTITY_START)?.[1]
  const [product,...clauses]=body.replace(QUANTITY_START,'').trim().split(PREFERENCE_BOUNDARY)
  return {
    query:product.replace(/^(?:el|la|los|las|de)\s+/,'').trim(),
    quantity:head===undefined?null:toQuantity(head),
    preferences:clauses.join(' '),
  }
}

export function quantityCorrection(text,expectingQuantity=false){
  const short=expectingQuantity?text.match(new RegExp('^('+NUMBER+')$')):null
  const match=text.match(QUANTITY_CORRECTION)||text.match(QUANTITY_UNITS)||short
  return match?toQuantity(match[1]):null
}

const optionRules=[
  ['drink','water',/\bagua(?: sin gas)?(?=\s*(?:$|\bo\b))/],
  ['drink','zero',/\b(?:in[ck]a kola(?: zero| sin azucar)?(?: personal)?|gaseosa (?:zero|sin azucar))$|^(?:zero|sin azucar)$/],
  ['drink','regular',/\b(?:gaseosa|soda)(?: personal| normal| regular)?(?=\s*(?:$|\bo\b))/],
  ['sauces','mayo',/\b(?:mayonesa(?: bembos)?|mayo)\b/],
  ['sauces','ketchup',/\b(?:ketchup|catsup)\b/],
  ['sauces','aji',/\b(?:aji(?: bembos)?)\b/],
  ['sauces','tartara',/\b(?:salsa\s+)?tartara\b/],
  ['extras','cheese',/\b(?:(?:extra de )?queso(?: extra)?)\b/],
  ['extras','bacon',/\b(?:tocino(?: extra)?|bacon)\b/],
  ['extras','egg',/\b(?:huevo(?: extra)?)\b/],
  ['extras','fries',/\b(?:papas? extras?|extra de papas?)\b/],
]

function sizeEntity(text,activeKey){
  const named=new RegExp('\\b(hamburguesas?|burgers?|papas?|fritas?|tamano|porcion)\\s+(?:(?:por|a|de|en)\\s+)?'+SIZE.source,'g')
  const grouped=[...text.matchAll(named)]
  const sizeId=size=>/^median/.test(size)?'medium':/^(?:grand|agrand)/.test(size)?'large':'regular'
  if(grouped.length){
    return grouped.map(([,name,size])=>({
      key:/^(?:hamburguesa|burger)/.test(name)?'burger':/^(?:papa|frita)/.test(name)?'fries':activeKey||'size',
      id:sizeId(size),
    }))
  }
  const size=text.match(SIZE)?.[1]
  if(!size)return null
  const shortSize=new RegExp('^(?:(?:mejor|cambia|ponlas?|dejalo|que sea)(?: a)?\\s+)?'+SIZE.source+'(?: por favor)?$')
  return activeKey&&shortSize.test(text)?[{key:activeKey,id:sizeId(size)}]:null
}

export const sharedDrink=text=>SHARED.test(text)
const NEGATIVE=/^(?:no\s+(?:quiero|incluyas|agregues|anadas|pongas)|sin|excepto|quita(?:r)?|retira(?:r)?|elimina(?:r)?)\s+/
export const optionRemoval=text=>NEGATIVE.test(text)
  &&/^(?:el |la |los |las )?(?:salsas?|mayonesa|mayo|aji|tartara|ketchup|catsup|extras?|queso|tocino|huevo|papas? extra)\b/.test(text.replace(NEGATIVE,''))

export function preferenceField(text){
  if(/\b(?:bebidas?|gaseosas?|agua|inca|fanta|chicha)\b/.test(text))return 'drink'
  if(/\b(?:salsas?|mayonesa|ketchup|aji|tartara)\b/.test(text))return 'sauces'
  if(/\bextras?\b/.test(text))return 'extras'
  if(/\b(?:papas?|fritas?)\b/.test(text))return 'fries'
  if(/\b(?:hamburguesas?|burgers?)\b/.test(text))return 'burger'
  return null
}

export function preferenceEntities(text,activeKey){
  const segments=text.replace(SHARED,' ').split(/\s+(?:y|e|o|pero)\s+|\s+(?=con\s+|sin\s+(?!(?:gas|azucar)\b)|excepto\s+)/)
  const values=[],unrecognized=[]
  let negative=false
  for(const raw of segments){
    let clause=raw.trim()
    if(!clause)continue
    if(NEGATIVE.test(clause))negative=true
    if(/^(?:con|cambia|prefiero|pon|agrega|anade)\s+/.test(clause))negative=false
    clause=clause.replace(NEGATIVE,'').replace(/^(?:con|prefiero|agrega|anade|pon)\s+/,'')
    const hits=optionRules.flatMap(([key,id,pattern])=>pattern.test(clause)?[{key,id}]:[])
    const namedSize=sizeEntity(clause,hits.length?null:activeKey)
    if(namedSize?.length&&!hits.some(hit=>hit.key==='extras'&&hit.id==='fries'))hits.push(...namedSize)
    if(hits.length){
      values.push(...hits.map(hit=>({...hit,negative,clause})))
    }else if(/\b(?:otra bebida|cambia(?: la)? bebida|otras papas|otro tamano)\b/.test(clause)){
      const key=/bebida/.test(clause)?'drink':/papas/.test(clause)?'fries':activeKey
      if(key)values.push({key,clear:true,clause})
      else unrecognized.push(clause)
    }else if(!/^(?:cambia las papas|cambia la hamburguesa|cambia las salsas)$/.test(clause)){
      unrecognized.push(clause)
    }
  }
  return {values,unrecognized,shared:sharedDrink(text)}
}

const aliases=product=>[productText(product.n),
  product.c==='black'?productText(product.n).replace(/\s+black$/,''):''].filter(Boolean)

function categoryMatches(product,category){
  if(category==='combos')return product.c==='combos'||product.c==='black'
  return product.c===category
}

export function categoryFor(text){
  const normalized=normalizeVoiceText(text)
  if(/^(?:combo|combos)$/.test(normalized))return 'combos'
  if(/^(?:hamburguesa|hamburguesas)$/.test(normalized))return 'hamb'
  return CATS.find(([,label])=>normalizeVoiceText(label)===normalized)?.[0]||null
}

export function resolveProducts(query,catalog){
  const normalized=productText(query)
  if(!normalized)return []
  const exact=catalog.filter(product=>productText(product.n)===normalized)
  if(exact.length)return exact
  const byAlias=catalog.filter(product=>aliases(product).includes(normalized))
  if(byAlias.length)return byAlias
  const category=categoryFor(query)
  if(category)return catalog.filter(product=>categoryMatches(product,category)).slice(0,4)
  const matches=rankProducts(normalized,catalog,.42)
  const best=matches[0]
  if(!best)return []
  const plausible=matches.filter(candidate=>candidate.score>=Math.max(.42,best.score-.16)).slice(0,4)
  if(best.score>=.76&&plausible.length===1)return [best.item]
  // Una coincidencia aproximada débil no se convierte en selección automática.
  if(plausible.length===1)return []
  return plausible.map(({item})=>item)
}

export function recommendationRequest(raw,text,catalog){
  if(!/recomiend|economico|para compartir|(?:menos|no mas|hasta|maximo)\s+(?:de\s+)?\d/.test(text)
    &&!/\b(?:presupuesto|tengo)\b.*\bsoles\b/.test(text))return null
  const number=raw.match(/(?:menos de|no m[aá]s de|hasta|m[aá]ximo|tengo)\s+(?:S\/\s*)?(\d+(?:[.,]\d{1,2})?)/i)
    ||raw.match(/(\d+(?:[.,]\d{1,2})?)\s*soles\b/i)
    ||raw.match(/S\/\s*(\d+(?:[.,]\d{1,2})?)/i)
  const budget=number?Number(number[1].replace(',','.')):null
  const strict=/\bmenos de\b/.test(text)&&!/\bno mas de\b/.test(text)
  const category=/\bcombos?\b/.test(text)?'combos':/\bhamburguesas?\b/.test(text)?'hamb':null
  const forTwo=/\bpara (?:dos|2)\b/.test(text)
  const sharing=/\bpara compartir\b/.test(text)
  const choices=catalog.filter(product=>
    (!category||categoryMatches(product,category)||(category==='combos'&&(forTwo||sharing)&&product.c==='promos'))
    &&(!forTwo||product.t==='2')
    &&(!sharing||product.t==='2'||product.t==='C')
    &&(!/\bclasic[oa]s?\b/.test(text)||productText(product.n).includes('clasic'))
    &&(budget===null||(strict?product.p<budget:product.p<=budget))
  ).sort((a,b)=>a.p-b.p).slice(0,4)
  return {choices,budget}
}
