import { LOC } from './locales.js'
import { P, norm } from './products.js'
import { configurationSteps, restoreConfiguration } from './productConfiguration.js'

// Escenario académico T4. Sin inventario real ni sustituciones automáticas.
const DEMO_STOCK={
  '2104':{b3:{fries:['large']},x2:null},
}

export const pickupLocations=LOC.filter(location=>location[4]&2)

export function pickupFor(code){
  const local=pickupLocations.find(location=>location[0]===String(code))
  if(!local)return null
  return {type:'retiro',localCode:local[0],local:local[1],text:local[1]+' · '+local[3],pickupAddress:local[2]}
}

export function availabilityLocation(ad){
  if(!ad)return null
  const name=norm(String(ad.local||''))
  return LOC.find(location=>location[0]===String(ad.localCode)||norm(location[1])===name
    ||(ad.type==='retiro'&&norm(String(ad.text||'').split(' · ')[0])===norm(location[1])))||null
}

const restriction=(ad,id)=>DEMO_STOCK[availabilityLocation(ad)?.[0]]?.[id]
export const productUnavailable=(ad,id)=>restriction(ad,id)===null
export const productHasLimitedOptions=(ad,id)=>Boolean(restriction(ad,id))
export const optionUnavailable=(ad,id,step,option)=>Boolean(restriction(ad,id)?.[step]?.includes(option))

export function configurationAvailability(ad,product,selection={}){
  if(productUnavailable(ad,product.id))return [{label:product.n,alternatives:[],step:null}]
  if(!restriction(ad,product.id))return []
  return configurationSteps(product).flatMap(step=>{
    const raw=selection?.[step.key]
    const chosen=Array.isArray(raw)?raw:[raw]
    return step.options.filter(option=>chosen.includes(option.id)&&optionUnavailable(ad,product.id,step.key,option.id))
      .map(option=>({step:step.key,label:option.label,alternatives:step.options.filter(item=>!optionUnavailable(ad,product.id,step.key,item.id))}))
  })
}

export function cartAvailability(cart,ad){
  if(!availabilityLocation(ad))return []
  return cart.flatMap(line=>{
    const product=P.find(item=>item.id===line.id)
    if(!product)return []
    const selection=restoreConfiguration(configurationSteps(product),line)
    return configurationAvailability(ad,product,selection).map(issue=>({...issue,line}))
  })
}
