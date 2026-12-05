import { money, P } from '../data/products.js'
import { matchVoiceIntent, normalizeVoiceText, resolveOrdinalChoice } from '../data/intents.js'
import { configurationDetails, configurationSteps, configuredCartOptions } from '../data/productConfiguration.js'
import { optionRemoval, orderRequest, preferenceEntities, preferenceField, productText, quantityCorrection, recommendationRequest, resolveProducts, sharedDrink } from './entities.js'

const CONFIRM=/^(?:si|confirm[ao](?:r)?(?: el pedido| el borrador)?|esta bien|de acuerdo|agrega(?:r)?lo(?: al carrito)?)$/
const CANCEL=/^(?:no|mejor no|cancela(?:r)?(?: (?:(?:el|mi) )?(?:pedido|borrador))?|olvida(?:lo)?|empecemos de nuevo)$/
const PRICE=/^(?:(?:cuanto (?:cuesta|sale)|precio|cual es el precio)(?: (?:de|del|de la|el|la|un|una))*)(?:\s+(.+))?$/
const ORDINAL=/^(?:(?:elijo|elige|opcion|la|el|numero)\s+)?(?:(?:la|el|opcion)\s+)?(?:[1-4]|primer[oa]?|segund[oa]|tercer[oa]|cuart[oa])$/
const OTHER=/^(?:no )?(?:(?:quiero|prefiero|dame) )?(?:(?:el|la) )?otr[oa](?: (?:combo|producto|opcion))?$/
const MAX_QUANTITY=99
const FIELD_NAMES={burger:'tamaño de hamburguesa',fries:'tamaño de papas',drink:'bebida',sauces:'salsas',extras:'extras',size:'tamaño'}
const semanticKey=step=>step.preference||step.key
const result=(draft,message,error=false)=>({draft,message,error})
const available=step=>step.options.map(option=>option.label).join(', ')
const prices=choices=>choices.map((p,i)=>''+(i+1)+'. '+p.n+' ('+money(p.p)+')').join('; ')
const validQuantity=quantity=>Number.isSafeInteger(quantity)&&quantity>0&&quantity<=MAX_QUANTITY

function presentation(draft){
  const steps=configurationSteps(draft.product)
  const selection=Object.fromEntries(steps.filter(step=>draft.selection[semanticKey(step)]!==undefined)
    .map(step=>[step.key,draft.selection[semanticKey(step)]]))
  const {options,missing,unitPrice}=configurationDetails(draft.product,steps,selection)
  const total=Math.round(unitPrice*100)*draft.quantity/100
  const issue=Object.values(draft.issues||{})[0]||null
  const focusStep=steps.find(step=>semanticKey(step)===issue?.key)||missing[0]
  const question=focusStep?{...focusStep,key:semanticKey(focusStep)}:null
  const selectionLabels=options.map(option=>option.label)
  draft={...draft,issue,question,selectionLabels,total}
  if(issue)return result({...draft,phase:'clarify'},issue.message,true)
  if(draft.pendingDrink){
    const {label}=steps.find(step=>semanticKey(step)==='drink').options.find(option=>option.id===draft.pendingDrink)
    return result({...draft,phase:'distribution'},
      '¿Quieres '+label+' para todas las unidades? Di “para todos” o indícame otra bebida. Este borrador admite una misma configuración para todas.')
  }
  if(question)return result({...draft,phase:'collect'},
    'Elige '+FIELD_NAMES[question.key]+' para '+draft.product.n+'. Opciones: '+available(question)+'.')
  const ready={...draft,phase:'review'}
  return result(ready,summary(ready)+' ¿Confirmas agregar al carrito?')
}

function summary(draft){
  return draft.quantity+' × '+draft.product.n
    +(draft.selectionLabels.length?': '+draft.selectionLabels.join(', '):'')
    +'. '+(draft.phase==='review'?'Total del producto ':'Subtotal provisional ')+money(draft.total)+'.'
}

function getChoice(text,choices,selectedId){
  if(OTHER.test(text)){
    return choices.filter(product=>product.id!==selectedId)
  }
  if(ORDINAL.test(text)){
    const index=resolveOrdinalChoice(text,choices.length)
    return index===null?[]:[choices[index]]
  }
  return resolveProducts(text.replace(/^(?:elige|elijo|prefiero)\s+/,''),choices)
}

function applyPreferences(draft,text,options={}){
  const steps=configurationSteps(draft.product)
  const question=draft.question||steps.find(step=>step.required&&!draft.selection[semanticKey(step)])
  const currentKey=options.compound?null:question&&semanticKey(question)
  const exactOption=!options.compound&&question?.options.find(option=>normalizeVoiceText(option.label)===text)
  const {values,unrecognized,shared}=exactOption
    ?{values:[{key:currentKey,id:exactOption.id,clause:text}],unrecognized:[],shared:false}
    :preferenceEntities(text,currentKey)
  const selection={...draft.selection}
  const issues={...draft.issues}
  const overLimit={...draft.overLimit}
  const unresolved=new Set()
  let pendingDrink=draft.pendingDrink
  for(const clause of unrecognized){
    const key=preferenceField(clause)||currentKey||'unknown'
    unresolved.add(key)
    issues[key]={key,message:'No puedo aplicar “'+clause+'” a este producto. Elige una opción disponible o di “ignora esa petición”.'}
  }
  const groups=new Map()
  for(const value of values){
    if(!groups.has(value.key))groups.set(value.key,[])
    groups.get(value.key).push(value)
  }
  for(const [key,entities] of groups){
    const step=steps.find(option=>semanticKey(option)===key)
    const valid=entities.every(entity=>entity.clear||step?.options.some(option=>option.id===entity.id))
    if(!step||!valid){
      issues[key]={key,message:'La opción “'+entities[0].clause+'” no está disponible para '+draft.product.n+'. Cambia la preferencia o di “ignora esa petición”.'}
      continue
    }
    const extraWithoutQualifier=key==='extras'&&entities.find(entity=>!entity.negative&&!/\bextras?\b/.test(entity.clause))
    if(extraWithoutQualifier){
      issues[key]={key,message:'Indica si “'+extraWithoutQualifier.clause+'” es un extra. Los extras tienen un recargo.'}
      continue
    }
    const baseIngredient=entities.find(entity=>entity.negative&&!/\bextras?\b/.test(entity.clause)
      &&draft.product.ing?.some(ingredient=>normalizeVoiceText(ingredient)===entity.clause.replace(/^(?:el|la|los|las)\s+/,'')))
    if(baseIngredient){
      issues.ingredient={key:'ingredient',message:'No puedo quitar el ingrediente base “'+baseIngredient.clause+'”. Solo puedes cambiar las opciones del personalizador.'}
      continue
    }
    const ids=[...new Set(entities.filter(item=>!item.clear&&!item.negative).map(item=>item.id))]
    if(!step.multiple&&(ids.length>1||entities.some(item=>item.negative))){
      issues[key]={key,message:'Elige una sola opción de '+FIELD_NAMES[key]+'. Opciones: '+available(step)+'.'}
      continue
    }
    if(!unresolved.has(key))delete issues[key]
    if(step.multiple){
      const next=new Set(overLimit[key]||selection[key]||[])
      for(const {id,negative} of entities){
        if(negative)next.delete(id)
        else if(id)next.add(id)
      }
      if(next.size>step.max){
        overLimit[key]=[...next]
        issues[key]={key,message:'Puedes seleccionar hasta '+step.max+' opciones de '+FIELD_NAMES[key]+'. Indica cuál de las solicitadas quieres quitar.'}
      }else{
        delete overLimit[key]
        selection[key]=[...next]
      }
      continue
    }
    if(entities.some(item=>item.clear))delete selection[key]
    if(key==='drink')pendingDrink=null
    if(ids[0]){
      if(key==='drink'&&draft.quantity>1&&!shared){
        pendingDrink=ids[0]
      }else selection[key]=ids[0]
    }
  }
  return presentation({...draft,selection,issues,pendingDrink,overLimit})
}

function selectProduct(draft,product,preferences=''){
  const steps=configurationSteps(product)
  const selection={}
  for(const step of steps){
    const key=semanticKey(step),previous=draft.selection?.[key]
    const validIds=step.options.map(option=>option.id)
    if(step.multiple&&Array.isArray(previous))selection[key]=previous.filter(id=>validIds.includes(id)).slice(0,step.max)
    else if(validIds.includes(previous))selection[key]=previous
  }
  const next={product,quantity:draft.quantity||1,choices:draft.choices||[],selection,issues:{},pendingDrink:null}
  return preferences?applyPreferences(next,preferences,{compound:true}):presentation(next)
}

function startOrder(draft,request,catalog){
  const quantity=request.quantity??draft?.quantity??1
  if(!validQuantity(quantity))return blocked(draft,'quantity','Elige una cantidad entera entre 1 y '+MAX_QUANTITY+'.')
  const choices=resolveProducts(request.query,catalog)
  if(!choices.length)return blocked(draft,'product','No pude identificar “'+request.query+'” en el catálogo. Indica un nombre o categoría.')
  const next={selection:draft?.selection||{},quantity,choices,preferences:request.preferences}
  if(choices.length===1)return selectProduct(next,choices[0],request.preferences)
  return result({...next,phase:'product'},'¿Cuál de estos productos deseas? '+prices(choices)+'.')
}

export function advanceConversation(draft,raw,{catalog=P,view,intent=matchVoiceIntent(raw,{view})}={}){
  const text=normalizeVoiceText(raw)
  if(!text)return null
  const price=text.replace(/^(?:quiero|quisiera|me gustaria) saber\s+/,'').match(PRICE)
  if(price){
    if(draft?.product&&!price[1])return result(draft,summary(draft))
    const choices=resolveProducts(price[1]||'',catalog)
    if(!choices.length)return result(draft,'Indica el nombre del producto para consultar su precio.',true)
    return result(draft,'Precios base: '+prices(choices)+'. Los adicionales y la entrega se calculan por separado.')
  }
  if(CANCEL.test(text)&&draft)return result(null,'Borrador cancelado. El carrito conserva los artículos confirmados.')
  if(draft&&intent?.id==='customization.add'&&!CONFIRM.test(text)){
    return result(draft,'Di “confirma” para agregar este borrador. '+questionFor(draft),draft.phase!=='review')
  }
  if(CONFIRM.test(text)){
    if(!draft)return result(null,'No hay un borrador pendiente de confirmación.',true)
    if(draft.phase==='distribution'&&/^(?:si|de acuerdo|esta bien)$/.test(text)){
      return advanceConversation(draft,'para todos',{catalog,view,intent:null})
    }
    if(draft.phase!=='review')return result(draft,'Aún falta resolver una elección. '+questionFor(draft),true)
    const steps=configurationSteps(draft.product)
    const selection=Object.fromEntries(steps.map(step=>[step.key,draft.selection[semanticKey(step)]]))
    const options=configuredCartOptions(draft.product,steps,selection,draft.quantity)
    return options?{...result(null,draft.quantity+' × '+draft.product.n+' agregado al carrito por '+money(draft.total)+'.'),
      add:{product:draft.product,options}}:result(draft,'La configuración ya no es válida. Revisa las opciones.',true)
  }
  // Preserva los comandos comerciales, de navegación y de accesibilidad ya existentes.
  const draftRemoval=draft?.product&&intent?.id==='cart.remove'&&optionRemoval(text)&&!/\bdel carrito\b/.test(text)
  if(!draftRemoval&&['navigation','accessibility','cart','tracking','checkout'].includes(intent?.scope))return null
  const recommendation=recommendationRequest(raw,text,catalog)
  if(recommendation&&!(draft?.product&&/^prefiero\b/.test(text))){
    if(!recommendation.choices.length)return result(draft,'No encontré coincidencias. Prueba otro presupuesto o categoría.',true)
    return result({phase:'recommendation',choices:recommendation.choices,quantity:1},
      'Te recomiendo estas opciones por precio base: '+prices(recommendation.choices)+'. Los adicionales y la entrega se calculan por separado. Elige una opción.')
  }
  if(draft?.choices?.length&&(draft.phase==='product'||draft.phase==='recommendation'||OTHER.test(text))){
    const exact=draft.phase==='product'&&catalog.find(product=>productText(product.n)===productText(text))
    let choices=exact?[exact]:getChoice(text,draft.choices,draft.product?.id)
    if(!choices.length&&draft.product&&OTHER.test(text)){
      choices=catalog.filter(product=>product.c===draft.product.c&&product.id!==draft.product.id).slice(0,4)
      if(!choices.length)return blocked(draft,'product','Indica el nombre del otro producto que deseas.')
    }
    if(choices.length===1)return selectProduct(draft,choices[0],draft.preferences)
    if(choices.length>1&&OTHER.test(text)){
      return result({...draft,choices,phase:'product'},'Indica cuál prefieres: '+prices(choices)+'.')
    }
  }
  const request=orderRequest(text)
  const rawQuantityIsInvalid=/(?:^|\s)-\s*\d+\b/.test(raw)||/\d+[.,]\d+\s*(?:combos?|hamburguesas?|unidades?)\b/i.test(raw)
    ||(/^(?:mejor|pon|deja|cambia|corrige)\b/.test(text)&&/\d+[.,]\d+\s*[.!?]?$/.test(raw))
  if((request||draft)&&rawQuantityIsInvalid){
    return blocked(draft,'quantity','Elige una cantidad entera entre 1 y '+MAX_QUANTITY+'.')
  }
  if(request)return startOrder(draft,request,catalog)
  if(!draft)return null
  if(!draft.product||draft.phase==='product'||draft.phase==='recommendation'){
    if(intent?.scope==='catalog')return null
    return result(draft,'Elige una de las opciones por nombre o número: '+prices(draft.choices)+'.',true)
  }
  if(/^(?:ignora esa peticion|seguir sin ese cambio)$/.test(text)&&draft.issue){
    const issues={...draft.issues},overLimit={...draft.overLimit}
    delete issues[draft.issue.key]
    delete overLimit[draft.issue.key]
    return presentation({...draft,issues,overLimit})
  }
  if(/^(?:ver |revisar )?resumen(?: del borrador)?$/.test(text)){
    return result(draft,summary(draft)+' '+questionFor(draft))
  }
  if(/^(?:opciones|que opciones|que puedo elegir)(?:\s+.+)?$/.test(text)){
    const key=Object.keys(FIELD_NAMES).find(key=>text.includes(FIELD_NAMES[key]))
      ||(/papas/.test(text)?'fries':/hamburguesa/.test(text)?'burger':null)
    const steps=configurationSteps(draft.product)
    const step=key?steps.find(step=>semanticKey(step)===key):draft.question
    return step?result(draft,'Opciones de '+FIELD_NAMES[semanticKey(step)]+': '+available(step)+'.')
      :result(draft,steps.map(step=>step.title+': '+available(step)).join('; ')+'.')
  }
  if(draft.pendingDrink&&sharedDrink(text)&&!/\b(?:agua|inca|gaseosa|zero)\b/.test(text)){
    return presentation({...draft,pendingDrink:null,selection:{...draft.selection,drink:draft.pendingDrink}})
  }
  if(/^(?:corrige|cambia) (?:la )?cantidad$/.test(text)){
    return blocked(draft,'quantity','Indica cuántas unidades deseas, por ejemplo “mejor tres”.')
  }
  const quantity=quantityCorrection(text,Boolean(draft.issues?.quantity))
  if(quantity!==null){
    if(!validQuantity(quantity))return blocked(draft,'quantity','Elige una cantidad entera entre 1 y '+MAX_QUANTITY+'.')
    const issues={...draft.issues}
    delete issues.quantity
    return presentation({...draft,quantity,issues})
  }
  if(intent?.scope==='catalog'&&/^(?:abre|abrir|busca|buscar|encuentra)\b/.test(text))return null
  if(/^(?:deten|detener|apaga|apagar|desactiva|desactivar|lee|leer|restablecer)\b/.test(text))return null
  return applyPreferences(draft,text)
}

function blocked(draft,key,message){
  return draft?.product?presentation({...draft,issues:{...draft.issues,[key]:{key,message}}}):result(draft,message,true)
}

function questionFor(draft){
  if(draft.issue)return draft.issue.message
  if(draft.pendingDrink)return 'Confirma la bebida para todas las unidades o elige otra.'
  if(draft.question)return 'Opciones de '+FIELD_NAMES[draft.question.key]+': '+available(draft.question)+'.'
  if(draft.phase==='review')return 'Puedes confirmar, corregir una preferencia o cancelar.'
  return 'Elige un producto de la lista.'
}
