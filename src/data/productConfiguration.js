import { norm } from './products.js'

const BURGER_IMAGES=['/products/burger-grill.jpg','/products/burger-classic.jpg','/products/burger-bacon.jpg']
const FRIES=[
  {id:'regular',label:'Papa Regular',price:0,image:'/products/fries.jpg',cm:8},
  {id:'medium',label:'Papa Mediana',price:2,image:'/products/fries.jpg',cm:10},
  {id:'large',label:'Papa Grande',price:4,image:'/products/fries.jpg',cm:12}
]
const DRINKS=[
  {id:'zero',label:'Inca Kola Zero personal',price:0,image:'/products/drink-inca.jpg',imageAlt:'Fotografía de una botella Inca Kola; la versión Zero puede variar.'},
  {id:'regular',label:'Gaseosa personal',price:0,image:'/products/drink-regular.jpg',imageAlt:'Vasos con bebidas frías y hielo en un restaurante, fotografía referencial.'},
  {id:'water',label:'Agua sin gas',price:1,image:'/products/drink-water.jpg',imageAlt:'Botella transparente de agua sin gas sobre fondo oscuro, fotografía referencial.'}
]
export const SAUCES=[
  {id:'mayo',label:'Mayonesa Bembos',price:0,image:'/products/sauce-mayo.jpg',imageAlt:'Mayonesa cremosa servida en un cuenco de vidrio, fotografía referencial.'},
  {id:'ketchup',label:'Ketchup',price:0,image:'/products/sauce-ketchup.jpg',imageAlt:'Botellas de kétchup y salsa picante sobre una mesa, fotografía referencial.'},
  {id:'aji',label:'Ají Bembos',price:0,image:'/products/sauce-aji.jpg',imageAlt:'Selección de botellas de salsas picantes, fotografía referencial.'},
  {id:'tartara',label:'Salsa tártara',price:0,image:'/products/sauce-tartara.jpg',imageAlt:'Salsa tártara cremosa en un envase individual junto a pollo empanizado.'}
]
export const EXTRAS=[
  {id:'cheese',label:'Queso extra',price:2,image:'/products/extra-cheese.svg'},
  {id:'bacon',label:'Tocino extra',price:3.5,image:'/products/extra-bacon.svg'},
  {id:'egg',label:'Huevo',price:2.5,image:'/products/extra-egg.svg'},
  {id:'fries',label:'Papas extra',price:3.5,image:'/products/extra-fries.svg'}
]

export function optionSet(p){
  const name=p.n.replace(/^Combo\s+/i,'').replace(/\s+Black$/i,'')
  const productName=name===p.n?'Hamburguesa':name
  const requiredBundle=['black','epica','combos','promos','menus'].includes(p.c)
  const requiredDrink=['black','combos','promos','menus'].includes(p.c)
  const burgers=[
    {id:'regular',label:`${productName} Regular`,price:0,image:BURGER_IMAGES[0],cm:11},
    {id:'medium',label:`${productName} Mediana`,price:3,image:BURGER_IMAGES[1],cm:13},
    {id:'large',label:`${productName} Grande`,price:6,image:BURGER_IMAGES[2],cm:15}
  ]
  return [
    {key:'burger',title:'Hamburguesa',options:burgers,required:true,multiple:false,max:1},
    {key:'fries',title:'Papas',options:FRIES,required:requiredBundle,multiple:false,max:1},
    {key:'drink',title:'Bebidas',options:DRINKS,required:requiredDrink,multiple:false,max:1},
    {key:'sauces',title:'Salsas',options:SAUCES,required:false,multiple:true,max:2},
    {key:'extras',title:'Extras',options:EXTRAS,required:false,multiple:true,max:2}
  ]
}

export function simpleOptions(p){
  if(p.id==='x1')return FRIES
  if(p.id==='x2')return DRINKS
  if(p.c==='hamb'){
    const name=p.n.replace(/^Hamburguesa\s+/i,'')
    return [
      {id:'regular',label:`${name} Regular`,price:0,image:BURGER_IMAGES[0]},
      {id:'medium',label:`${name} Mediana`,price:3,image:BURGER_IMAGES[1]},
      {id:'large',label:`${name} Grande`,price:6,image:BURGER_IMAGES[2]}
    ]
  }
  if(p.c==='pollo')return [
    {id:'regular',label:'Porción Regular',price:0,image:p.image},
    {id:'large',label:'Porción Grande',price:4,image:p.image}
  ]
  return [
    {id:'regular',label:'Tamaño Regular',price:0,image:p.image},
    {id:'medium',label:'Tamaño Mediano',price:3,image:p.image},
    {id:'large',label:'Tamaño Grande',price:6,image:p.image}
  ]
}

export const usesBundleBuilder=product=>['black','epica','combos','promos','menus'].includes(product.c)

export function configurationSteps(product){
  if(usesBundleBuilder(product))return optionSet(product)
  const preference=product.id==='x1'?'fries':product.id==='x2'?'drink':product.c==='hamb'?'burger':'size'
  const title={fries:'Papas',drink:'Bebidas',burger:'Hamburguesa',size:'Tamaño'}[preference]
  return [{key:'simple',preference,title,options:simpleOptions(product),required:true,multiple:false,max:1}]
}

export function configurationDetails(product,steps,selection){
  const options=[]
  const missing=[]
  for(const step of steps){
    const value=selection[step.key]
    const ids=step.multiple?(Array.isArray(value)?value:[]):value?[value]:[]
    const selected=step.options.filter(option=>ids.includes(option.id))
    if((step.required&&!selected.length)||selected.length!==ids.length||selected.length>step.max){
      missing.push(step)
    }
    options.push(...selected)
  }
  const cents=Math.round(product.p*100)+options.reduce((sum,option)=>sum+Math.round(option.price*100),0)
  return {options,missing,unitPrice:cents/100}
}

export function configuredCartOptions(product,steps,selection,quantity){
  const {options,missing,unitPrice}=configurationDetails(product,steps,selection)
  if(missing.length||!Number.isSafeInteger(quantity)||quantity<1)return null
  return {
    u:unitPrice,
    q:quantity,
    o:options.map(option=>option.label).join(', '),
    selection:Object.fromEntries(steps.map(step=>[step.key,step.multiple?[...(selection[step.key]||[])]:selection[step.key]||''])),
  }
}



export function restoreConfiguration(steps,line){
  const text=norm(line?.o||'')
  return Object.fromEntries(steps.map(step=>{
    const validIds=new Set(step.options.map(option=>option.id))
    const stored=line?.selection?.[step.key]
    const legacy=()=>step.options.filter(option=>text.includes(norm(option.label))).map(option=>option.id)
    if(step.multiple){
      return [step.key,Array.isArray(stored)
        ?[...new Set(stored.filter(id=>validIds.has(id)))].slice(0,step.max)
        :legacy().slice(0,step.max)]
    }
    return [step.key,validIds.has(stored)?stored:legacy()[0]||'']
  }))
}
