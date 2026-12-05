import { configurationSteps, configuredCartOptions, restoreConfiguration } from '../data/productConfiguration.js'
import { configurationAvailability } from '../data/availability.js'
import { replaceCartItem } from './cartItems.js'

export function openLineDraft(product,line){
  return {selection:restoreConfiguration(configurationSteps(product),line),quantity:line.q}
}

export function editLine(cart,original,product,selection,quantity,ad){
  const line=cart.find(line=>line.k===original.k)
  if(!line||line!==original||line.id!==product.id){
    return {ok:false,cart,error:'La línea cambió. Vuelve al carrito y ábrela otra vez.'}
  }
  const configured=configuredCartOptions(product,configurationSteps(product),selection,quantity)
  if(!configured)return {ok:false,cart,error:'Completa las opciones obligatorias e indica una cantidad entera mayor que cero.'}
  const issues=configurationAvailability(ad,product,configured.selection)
  if(issues.length)return {ok:false,cart,error:'No disponible en este local: '+issues.map(issue=>issue.label).join(', ')+'.'}
  const key=product.id+'|'+configured.o
  const result=replaceCartItem(cart,line.k,{...line,...configured,k:key},key+'|rapida')
  const position=cart.indexOf(line)
  return {ok:result.found,cart:result.cart,key:result.cart[position].k}
}
