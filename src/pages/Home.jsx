import { useEffect, useRef, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { P, CATS, byCat } from '../data/products'
import Section from '../components/Section'
import AppIcon from '../components/AppIcon'
import ReferenceImage from '../components/ReferenceImage'

const CATEGORY_IMAGES={
  black:'/products/category-burger.png',
  epica:'/products/category-burger.png',
  promos:'/products/category-combo.svg',
  combos:'/products/category-combo.svg',
  hamb:'/products/category-burger.png',
  menus:'/products/category-combo.svg',
  comp:'/products/category-fries.png',
  pollo:'/products/category-chicken.svg',
  lonch:'/products/category-combo.svg'
}

export default function Home(){
  const{go,openProduct,setVf,cat}=useStore()
  const[i,setI]=useState(0),[ld,setLd]=useState(true),sc=useRef()
  useEffect(()=>{const t=setTimeout(()=>setLd(false),700);return()=>clearTimeout(t)},[])
  const S=[
    ['BLACK WEEK','50% DTO. en combos regulares · válido en web, app y call center','Compra aquí',()=>go('cat','black'),'/products/burger-combo.jpg'],
    ['Combo Extrema Black','Hamburguesa + papas + gaseosa por S/ 17.90','Personalizar combo',()=>openProduct(P[0]),'/products/burger-bacon.jpg'],
    ['Promos para 2','Desde S/ 19.90 para compartir','Ver promos',()=>{setVf('2');go('promos')},'/products/burger-classic.jpg']]
  const s=S[i]
  const more=(v,c)=><button className="link text-sm text-brand" onClick={()=>c?go('cat',c):go(v)}>Ver todo</button>
  return <div className="max-w-6xl mx-auto p-4">
    <h1 className="sr-only">Bembos · Inicio</h1>
    <section aria-label="Banner" aria-roledescription="carrusel" className="promo-hero relative rounded-2xl border-2 border-line p-8 min-h-[250px] flex flex-col justify-center gap-3 text-white bg-gradient-to-br from-[#05021f] to-brand">
      <img className="promo-hero__photo" src={s[4]} alt="" aria-hidden="true"/>
      <span className="promo-hero__shade" aria-hidden="true"/>
      <h2 className="text-4xl md:text-6xl font-extrabold italic">{s[0]}</h2><p>{s[1]}</p>
      <button className="self-start bg-alert text-onalert border-2 border-line rounded-lg px-5 py-2 font-extrabold" onClick={s[3]}>{s[2]}</button>
      <div className="absolute bottom-3 right-4 flex items-center gap-1">
        <button className="w-10 h-10 rounded-lg bg-soft text-ink border-2 border-line" aria-label="Banner anterior" onClick={()=>setI((i+2)%3)}><AppIcon name="ChevronLeft"/></button>
        {S.map((_,k)=><button key={k} aria-label={'Banner '+(k+1)} aria-current={k===i} onClick={()=>setI(k)} className={'w-7 h-7 rounded-lg bg-soft text-ink border-2 border-line '+(k===i?'':'opacity-50')}>{k+1}</button>)}
        <button className="w-10 h-10 rounded-lg bg-soft text-ink border-2 border-line" aria-label="Banner siguiente" onClick={()=>setI((i+1)%3)}><AppIcon name="ChevronRight"/></button>
      </div>
    </section>
    <div className="flex items-center gap-2 my-4">
      <button className="w-10 h-10 rounded-lg bg-soft border-2 border-line" aria-label="Categorías anteriores" onClick={()=>sc.current.scrollBy({left:-300,behavior:'smooth'})}><AppIcon name="ChevronLeft"/></button>
      <div ref={sc} role="group" aria-label="Categorías de menú" className="flex gap-2 overflow-x-auto flex-1 px-2 pt-2">
        {CATS.map(c=><button key={c[0]} onClick={()=>go('cat',c[0])} aria-pressed={cat===c[0]} className="category-card">
          <span className="category-card__media" aria-hidden="true"><ReferenceImage src={CATEGORY_IMAGES[c[0]]} alt="" label={c[1]} className="category-card__image"/></span>
          <span className="category-card__label">{c[1]}</span>
          {cat===c[0]&&<span className="sr-only">Seleccionada</span>}
        </button>)}
      </div>
      <button className="w-10 h-10 rounded-lg bg-soft border-2 border-line" aria-label="Categorías siguientes" onClick={()=>sc.current.scrollBy({left:300,behavior:'smooth'})}><AppIcon name="ChevronRight"/></button>
    </div>
    {ld?<div role="status">
      <span className="sr-only">Cargando productos</span>
      <div className="grid-p" aria-hidden="true">{[1,2,3,4].map(k=><div key={k} className="h-52 rounded-2xl bg-line animate-pulse"/>)}</div>
    </div>:<>
      <Section title="Black Week" list={P.filter(p=>p.c==='black')} right={more('cat','black')}/>
      <Section title="Promos Exclusivas" list={P.filter(p=>p.c==='promos').slice(0,5)} right={more('promos')}/>
      <Section title="Las mejores hamburguesas" list={byCat('hamb')}/>
    </>}
  </div>
}
