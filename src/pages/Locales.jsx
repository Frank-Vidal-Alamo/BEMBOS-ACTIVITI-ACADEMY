import { useEffect, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { LOC, FAQ } from '../data/locales'
import { norm } from '../data/products'
import Empty from '../components/Empty'
import AppIcon from '../components/AppIcon'

export default function Locales(){
  const{setAd,toast,voiceLocaleQuery,setVoiceLocaleQuery,voiceLocaleDispatch,setVoiceLocaleDispatch}=useStore()
  const[q,setQ]=useState(''),[d,setD]=useState('all')
  useEffect(()=>{
    if(voiceLocaleQuery){setQ(voiceLocaleQuery);setVoiceLocaleQuery('')}
    if(voiceLocaleDispatch){setD(voiceLocaleDispatch);setVoiceLocaleDispatch('')}
  },[voiceLocaleQuery,setVoiceLocaleQuery,voiceLocaleDispatch,setVoiceLocaleDispatch])
  const L=LOC.filter(l=>norm(l[1]+l[2]+l[3]).includes(norm(q))&&(d==='all'||(d==='delivery'?(l[4]&1)===1:l[4]>=2)))
  const clear=()=>{setQ('');setD('all')}
  return <div className="max-w-6xl mx-auto p-4">
    <h1 className="text-3xl font-extrabold my-3 text-brand">Locales Bembos cerca de ti</h1>
    <label htmlFor="lq" className="font-bold text-sm">Nombre de tienda o distrito</label>
    <input id="lq" className="field" value={q} onChange={e=>setQ(e.target.value)} placeholder="Miraflores, La Molina…"/>
    <div className="flex flex-wrap gap-2 my-3" role="group" aria-label="Tipo de despacho">
      {[['all','Todos',null],['delivery','Delivery','Bike'],['retiro','Retiro en tienda','Store']].map(([k,l,icon])=><button key={k} className="chip inline-flex items-center gap-1.5" aria-pressed={d===k} onClick={()=>setD(k)}>{icon&&<AppIcon name={icon} size={16}/>}<span>{l}</span></button>)}
      {(q||d!=='all')&&<button className="ghost" onClick={clear}>Limpiar</button>}
    </div>
    <p className="sr-only" role="status">{L.length} locales</p>
    {L.length?<div className="grid-p">{L.map(l=><article key={l[0]} className="card">
      <b>({l[0]}) {l[1]}</b><span className="text-sm text-muted">{l[2]}</span>
      <span className="flex flex-wrap gap-3 text-sm">{(l[4]&1)===1&&<span className="inline-flex items-center gap-1"><AppIcon name="Bike" size={15}/>Delivery</span>}{l[4]>=2&&<span className="inline-flex items-center gap-1"><AppIcon name="Store" size={15}/>Retiro en tienda</span>}</span>
      <button className="btn inline-flex items-center justify-center gap-2" onClick={()=>{setAd({type:d==='delivery'?'delivery':'retiro',text:l[1],local:l[1]});toast('✔ Local seleccionado: '+l[1])}}><AppIcon name="MapPin" size={17}/>Seleccionar local</button>
    </article>)}</div>:<Empty icon="MapPin" t="No encontramos locales con esa búsqueda." b="Limpiar búsqueda" f={clear}/>}
    <h2 className="text-xl font-extrabold mt-8 mb-2">Preguntas frecuentes</h2>
    {FAQ.map(([a,b])=><details key={a} className="border-2 border-line rounded-xl p-3 my-2"><summary className="cursor-pointer font-bold">{a}</summary><p className="mt-2">{b}</p></details>)}
  </div>
}
