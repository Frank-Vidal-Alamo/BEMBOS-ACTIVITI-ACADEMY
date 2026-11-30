import { useEffect, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { useVoice } from '../context/VoiceContext'
import { P, money } from '../data/products'
import AppIcon from './AppIcon'

const PPL=[['1','1 persona'],['2','2 personas'],['3','3 o más']],BUD=[['20','Hasta S/ 20'],['35','Hasta S/ 35'],['999','Sin límite']],PF=[['clasico','Clásico'],['sinpicante','Sin picante'],['compartir','Compartir']]
const Q=['Ir al inicio','Ir al menú','Ver hamburguesas','Ver combos','Promos Exclusivas','Promociones para 2','Abrir locales','Delivery','Retiro en tienda','Buscar local Miraflores','Iniciar sesión','Ver favoritos','Abrir carrito','Seguir mi pedido','Activar alto contraste','Aumentar texto','Opciones visibles']
const label=(st,handsFree)=>{
  if(st.startsWith('error'))return 'Error de reconocimiento de voz.'
  if(st==='listening')return handsFree?'Escucha manos libres activa. Di una instrucción.':'Escuchando…'
  if(st==='processing')return 'Procesando tu instrucción…'
  if(st==='done')return handsFree?'Ejecutado. La escucha se reanudará al terminar la respuesta.':'Ejecutado.'
  return handsFree?'Preparando escucha manos libres…':'Listo. Activa la escucha en este panel de accesibilidad.'
}

export default function VoiceAssistant(){
  const{openProduct,view,product}=useStore(),{vst,fb,history,run,handsFree,recommendation}=useVoice()
  const[tx,setTx]=useState(''),[r,setR]=useState({})
  const customizing=view==='product'&&product
  const isCombo=customizing&&['black','epica','combos','promos','menus'].includes(product.c)
  const productCommands=isCombo
    ?['Opciones de hamburguesa','Hamburguesa regular','Hamburguesa mediana','Hamburguesa grande','Opciones de papas','Papas regulares','Papas medianas','Papas grandes','Opciones de bebidas','Inca Kola Zero','Siguiente paso','Revisar resumen','Agregar al carrito']
    :['Opciones','Elegir regular','Elegir mediana','Elegir grande','Agregar al carrito']
  const res=r.p&&r.b?P.filter(p=>p.p<=+r.b
    &&(r.p==='2'?p.t==='2':r.p==='3'?p.t==='C':!p.t&&['black','combos','hamb','menus'].includes(p.c))
    &&!(r.f==='sinpicante'&&p.ing.some(i=>/aji/.test(i)))
    &&!(r.f==='clasico'&&r.p==='1'&&/Extrema|Doble/.test(p.n))).slice(0,3):null
  useEffect(()=>{
    if(recommendation)setR(current=>({...current,...recommendation}))
  },[recommendation])
  const Opt=(k,L)=><div className="flex flex-wrap gap-2 my-2" role="group">{L.map(([v,l])=><button type="button" key={v} className="chip" aria-pressed={r[k]===v} onClick={()=>setR({...r,[k]:v})}>{l}</button>)}</div>
  return <section id="voice-assistant" className="mt-4 rounded-xl border border-line bg-card p-3" aria-labelledby="voice-title">
    <header className="mb-3">
      <div><h3 id="voice-title" className="font-extrabold">Asistente Bembos</h3><p className="text-xs">Navega, busca productos y personaliza sin salir de la página.</p></div>
    </header>
    <div className="voice-status flex items-center justify-between gap-3 p-3 rounded-xl">
      <p className="text-sm font-bold" role="status" aria-live="polite">{label(vst,handsFree)}</p>
      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold" aria-label={handsFree?'Escucha manos libres activada':'Escucha manos libres desactivada'}>
        <AppIcon name={handsFree?'Mic':'MicOff'} size={16}/>{handsFree?'Activa':'Pausada'}
      </span>
    </div>
    <p className="text-xs text-muted mt-1">Activa o detén la escucha desde el control de voz de este panel. El reconocimiento depende del navegador, el permiso del micrófono y la conexión; también puedes escribir.</p>
    <form onSubmit={e=>{e.preventDefault();if(tx.trim()){run(tx);setTx('')}}}>
      <label htmlFor="cmd" className="font-bold text-sm block mt-3">Escribe una instrucción</label>
      <div className="flex gap-2"><input id="cmd" className="field" value={tx} onChange={e=>setTx(e.target.value)} placeholder={customizing?'Ej.: hamburguesa mediana o siguiente paso':'Ej.: abrir carrito o elegir Combo Extrema Black'}/><button className="btn" type="submit">Enviar</button></div>
    </form>
    {fb&&<p className="font-bold my-2" role={vst.startsWith('error')?'alert':'status'} aria-live="polite">{fb}</p>}
    <section aria-label="Historial de comandos" className="my-3">
      <h4 className="font-extrabold">Conversación reciente</h4>
      {history.length?<ol className="voice-history mt-2" aria-live="polite" aria-relevant="additions">{history.map((h,i)=><li key={i}><p className="text-xs font-bold text-muted">Tú · {h.command}</p><p>{h.response}</p></li>)}</ol>:<p className="text-sm text-muted mt-1">Las instrucciones y respuestas aparecerán aquí.</p>}
    </section>
    {customizing&&<section className="my-3 rounded-xl border-2 border-brand bg-soft p-3" aria-labelledby="voice-customize-title">
      <h4 id="voice-customize-title" className="font-extrabold">Te ayudo a personalizar {product.n}</h4>
      <p className="mt-1 text-sm">Di o escribe una opción, por ejemplo “hamburguesa mediana”. También puedes pedir las opciones, avanzar, revisar el resumen o agregar al carrito. Si el micrófono no está disponible, usa estos botones.</p>
      <div className="flex flex-wrap gap-2 mt-2" aria-label="Comandos para personalizar">
        {productCommands.map(command=><button type="button" key={command} className="chip" onClick={()=>run(command)}>{command}</button>)}
      </div>
    </section>}
    <h4 className="font-extrabold">Acciones rápidas</h4>
    <div className="flex flex-wrap gap-2 my-2">{Q.map(q=><button type="button" key={q} className="chip" onClick={()=>run(q)}>{q}</button>)}</div>
    <section id="voice-recommender" className="mt-3" aria-labelledby="recommend-title">
      <h4 id="recommend-title" className="font-extrabold">Recomendador de combos</h4>
      <p className="text-sm">¿Para cuántas personas?</p>{Opt('p',PPL)}
      <p className="text-sm">Presupuesto</p>{Opt('b',BUD)}
      <p className="text-sm">Preferencia</p>{Opt('f',PF)}
      {res&&(res.length
        ?res.map(p=><div key={p.id} className="flex justify-between items-center gap-2 py-2 border-b border-line"><span className="flex items-center gap-2"><img className="h-10 w-12 object-cover rounded" src={p.image} alt=""/><span>{p.n} · {money(p.p)}</span></span><button type="button" className="btn" onClick={()=>openProduct(p)}>Elegir opciones</button></div>)
        :<p className="err" role="alert">Sin resultados con esos filtros. Sube el presupuesto.</p>)}
    </section>
  </section>
}
