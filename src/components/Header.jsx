import { useRef, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { money } from '../data/products'
import AppIcon from './AppIcon'

const NAV=[['menu','Menú','UtensilsCrossed'],['promos','Promos Exclusivas','BadgePercent'],['loy','Programa Lealtad','Heart'],['locales','Locales','MapPin']]
export default function Header(){
  const{view,go,setVf,sq,setSq,q,setQ,user,cart,sub,ad,favs,setM,toast,busy}=useStore()
  const[navOpen,setNavOpen]=useState(false)
  const navToggle=useRef(null)
  const n=cart.reduce((s,l)=>s+l.q,0)
  const copy=()=>{try{navigator.clipboard.writeText('01419-1919')}catch{}toast('Teléfono 01419-1919 copiado')}
  const navigate=page=>{
    setVf('all')
    go(page)
    setNavOpen(false)
  }
  const closeNavOnEscape=event=>{
    if(event.key==='Escape'&&navOpen){
      event.preventDefault()
      setNavOpen(false)
      navToggle.current?.focus()
    }
  }
  const tb='bg-transparent text-white font-extrabold px-2 py-1 rounded-lg whitespace-nowrap'
  return <header className="sticky top-0 z-20">
    <div className="header-main text-white border-b-2 border-line">
      <button className="header-brand text-3xl font-extrabold italic tracking-tighter text-white bg-transparent border-b-4 border-sun" disabled={busy} onClick={()=>navigate('home')} aria-label="Bembos, ir a inicio">BEMBOS</button>
      <button ref={navToggle} type="button" className="header-nav-toggle" aria-expanded={navOpen} aria-controls="primary-navigation" onClick={()=>setNavOpen(open=>!open)} onKeyDown={closeNavOnEscape}>
        <AppIcon name={navOpen?'X':'Menu'} size={19}/><span>{navOpen?'Cerrar menú':'Menú'}</span>
      </button>
      <nav id="primary-navigation" aria-label="Principal" data-open={navOpen} onKeyDown={closeNavOnEscape} className="header-nav">
        {NAV.map(([k,l,icon])=><button key={k} disabled={busy} className={tb+' uppercase text-sm '+(view===k?'!text-sun underline':'')} aria-current={view===k?'page':undefined} onClick={()=>navigate(k)}><AppIcon name={icon} size={17}/>{l}</button>)}
        <button className={tb} disabled={busy} aria-label="Buscar" aria-expanded={sq} onClick={()=>setSq(!sq)}><AppIcon name="Search" size={18}/></button>
      </nav>
      <button className={tb+' header-call text-sm'} disabled={busy} onClick={copy} aria-label="Llámanos 01419-1919. Copiar teléfono"><AppIcon name="Phone" size={16}/> Llámanos <b className="text-sun">01419-1919</b></button>
      <button className={tb+' header-login text-sm'} disabled={busy} onClick={()=>go('login')}><AppIcon name="UserRound" size={17}/> <span className="header-greeting">Hola, </span><b className="text-sun">{user?user.n:'Iniciar Sesión'}</b></button>
      <button className="header-cart bg-sun text-black font-extrabold rounded-full px-4 py-2" disabled={busy} onClick={()=>setM({t:'cart'})} aria-label={'Carrito, '+n+' productos, '+money(sub)}><AppIcon name="ShoppingCart" size={18}/>{money(sub)}{n>0&&' ('+n+')'}</button>
    </div>
    {sq&&<div role="search" className="flex gap-2 p-2 bg-soft"><input autoFocus className="field" aria-label="Buscar productos" placeholder="Buscar hamburguesa, combo…" value={q} onChange={e=>setQ(e.target.value)}/>{q&&<button className="ghost whitespace-nowrap" onClick={()=>setQ('')}>✕ Limpiar</button>}</div>}
    <div className="bg-soft flex flex-wrap items-center gap-2 px-4 py-2 text-sm border-b border-line">
      <button className="bg-sun text-black rounded-full px-3 py-1 font-extrabold inline-flex items-center gap-1.5" disabled={busy} onClick={()=>setM({t:'addr'})}><AppIcon name="MapPin" size={16}/>{ad?(ad.type==='delivery'?'Delivery: ':'Retiro: ')+ad.text:'¡Comienza tu pedido! Elige tu dirección'}</button>
      <span className="flex-1"/>
      <button className="link inline-flex items-center gap-1" onClick={()=>go('favs')}><AppIcon name="Heart" size={16}/> Mis Favoritos ({favs.length})</button>
      <button className="link inline-flex items-center gap-1" onClick={()=>setM({t:'track'})}><AppIcon name="MapPin" size={16}/> Sigue tu pedido</button>
      <button className="ghost inline-flex items-center gap-1" onClick={()=>setM({t:'rent'})}><AppIcon name="Store" size={16}/> Alquila tu local</button>
    </div>
  </header>
}
