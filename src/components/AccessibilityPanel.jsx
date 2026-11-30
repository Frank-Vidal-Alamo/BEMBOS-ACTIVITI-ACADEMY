import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { useA11y } from '../context/A11yContext'
import { useVoice } from '../context/VoiceContext'
import VoiceAssistant from './VoiceAssistant'
import Modal from './Modal'
import AppIcon from './AppIcon'

const MD=[
  {k:'std',name:'Estándar',desc:'Paleta Bembos',swatches:['#1a0fd0','#ffb800','#e5192d']},
  {k:'pro',name:'Protanopía',desc:'Rojo-verde',swatches:['#174ea6','#f3c64e','#157c75']},
  {k:'deu',name:'Deuteranopía',desc:'Rojo-verde',swatches:['#2542a8','#edb949','#b45b32']},
  {k:'tri',name:'Tritanopía',desc:'Azul-amarillo',swatches:['#14776b','#e6a14a','#c74464']},
  {k:'hc',name:'Alto contraste',desc:'Contraste reforzado',swatches:['#000000','#ffeb00','#ffffff']}
]
const TG=[['sp','Espaciado de lectura ampliado'],['hl','Fuente de alta legibilidad'],['simple','Interfaz simplificada'],['fv','Foco de teclado resaltado']]

export default function AccessibilityPanel(){
  const{setM,toast}=useStore(),{a,setA,reset,reading}=useA11y()
  const{handsFree,setHandsFreeMode,speakResponse,pauseVoicePlayback,stopVoicePlayback}=useVoice()
  const[audit,setAudit]=useState({status:'idle',violations:[],passes:0,incomplete:0,error:''})
  const auditPage=async()=>{
    setAudit({status:'running',violations:[],passes:0,incomplete:0,error:''})
    try{
      const{default:axe}=await import('axe-core')
      const result=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}})
      setAudit({status:'complete',violations:result.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>n.target.join(', '))})),passes:result.passes.length,incomplete:result.incomplete.length,error:''})
    }catch(error){
      setAudit({status:'error',violations:[],passes:0,incomplete:0,error:error instanceof Error?error.message:'No se pudo ejecutar axe-core.'})
    }
  }
  const say=()=>{
    const activeBlock=document.getElementById('product-review-title')?.closest('section')
      ||document.getElementById('product-step-title')?.closest('section')
      ||document.getElementById('scale-title')?.closest('section')
    const text=(activeBlock?.innerText||document.getElementById('main')?.innerText||'').trim().slice(0,2500)
    if(!text){speakResponse('');return}
    speakResponse(text)
  }
  const pause=()=>pauseVoicePlayback()
  return <Modal t="Accesibilidad" x={()=>setM(null)}>
    <section aria-labelledby="color-title">
      <h3 id="color-title" className="font-extrabold mt-2">Daltonismo y contraste</h3>
      <p className="text-sm text-muted">Elige una paleta para toda la interfaz. Cada opción incluye nombre e indicador visual.</p>
      <div className="a11y-palette-grid my-3" role="group" aria-label="Paleta de color">
        {MD.map(({k,name,desc,swatches})=><button key={k} className="a11y-palette" aria-pressed={a.m===k} onClick={()=>setA({...a,m:k})}>
          <span className="a11y-swatches" aria-hidden="true">{swatches.map(color=><i key={color} style={{backgroundColor:color}}/>)}</span>
          <span className="flex items-center justify-between gap-2"><b>{name}</b><span aria-hidden="true">{a.m===k?'✓':'○'}</span></span>
          <span className="text-xs text-muted">{desc}</span>
          <span className="sr-only">{a.m===k?'Seleccionado':'Seleccionar'}</span>
        </button>)}
      </div>
    </section>
    <section aria-labelledby="type-title">
      <h3 id="type-title" className="font-extrabold mt-4">Lectura y tipografía</h3>
      <p className="text-sm text-muted">Ajusta el tamaño y las ayudas de lectura a tu preferencia.</p>
      <div className="flex flex-wrap gap-2 my-2" role="group" aria-label="Escala de texto">{[100,125,150,200].map(n=><button key={n} className="chip" aria-pressed={a.fs===n} onClick={()=>setA({...a,fs:n})}>{n}%</button>)}</div>
      <div className="a11y-toggles">{TG.map(([k,l])=><label key={k} className="a11y-toggle"><input type="checkbox" className="w-auto" checked={a[k]} onChange={()=>setA({...a,[k]:!a[k]})}/><span>{l}</span></label>)}</div>
    </section>
    <section aria-labelledby="speech-title">
      <h3 id="speech-title" className="font-extrabold mt-4">Lectura en voz alta</h3>
      <label className="a11y-toggle a11y-toggle--reader mt-3">
        <input type="checkbox" checked={a.hoverRead} onChange={()=>setA({...a,hoverRead:!a.hoverRead})} aria-describedby="hover-read-help"/>
        <span>
          <span className="block font-extrabold">Leer solo el elemento bajo el puntero o el foco</span>
          <span id="hover-read-help" className="block text-xs text-muted">Activado: lee únicamente el elemento señalado; no recorre ni lee toda la página automáticamente.</span>
        </span>
        <span className="a11y-reader-state" aria-hidden="true">{a.hoverRead?'Activado':'Desactivado'}</span>
      </label>
      <p className="mt-2 text-sm text-muted">La lectura automática interrumpe el audio anterior al cambiar de elemento. «Reproducir» es manual: lee el paso, el resumen o el visor de producto actual. Esta ayuda complementa, pero no sustituye, un lector de pantalla.</p>
      <div className="flex flex-wrap gap-2 my-2">
        <button className="chip inline-flex items-center gap-1.5" onClick={say}><AppIcon name="Play" size={15}/>Reproducir</button>
        <button className="chip inline-flex items-center gap-1.5" onClick={pause}><AppIcon name="Pause" size={15}/>Pausar / reanudar</button>
        <button className="chip inline-flex items-center gap-1.5" onClick={stopVoicePlayback}><AppIcon name="Square" size={13}/>Detener</button>
      </div>
      <p className="a11y-reader-status" role="status" aria-live="polite">{reading}</p>
    </section>
    <section aria-labelledby="handsfree-title" className="mt-5 border-t border-line pt-4">
      <h3 id="handsfree-title" className="font-extrabold">Asistente de voz en toda la página</h3>
      <p className="text-sm text-muted mt-1">Activa la escucha manos libres solo cuando quieras. No tendrás que pulsar para hablar en cada instrucción; se mantiene activa hasta que la detengas, cierres la página o el navegador informe un error. Requiere permiso del micrófono y puede necesitar conexión a internet.</p>
      <button type="button" className="btn btn-sun mt-3 inline-flex items-center gap-2" aria-pressed={handsFree} onClick={()=>setHandsFreeMode(!handsFree)}>
        <AppIcon name={handsFree?'Square':'Mic'} size={16}/>{handsFree?'Detener escucha manos libres':'Activar escucha manos libres'}
      </button>
      <VoiceAssistant/>
    </section>
    <section aria-labelledby="audit-title" className="mt-5 border-t border-line pt-4">
      <h3 id="audit-title" className="font-extrabold">Auditoría de accesibilidad</h3>
      <p className="text-sm text-muted">Ejecuta axe-core en la página actual con reglas WCAG 2.0/2.1/2.2 A y AA. Revisa manualmente cada resultado.</p>
      <button className="btn mt-2" onClick={auditPage} disabled={audit.status==='running'} aria-busy={audit.status==='running'}>{audit.status==='running'?'Analizando…':'Auditar esta página'}</button>
      {audit.status==='running'&&<p className="mt-2" role="status" aria-live="polite">Analizando la página actual con axe-core…</p>}
      {audit.status==='error'&&<p className="err mt-2" role="alert">No se pudo completar la auditoría: {audit.error}</p>}
      {audit.status==='complete'&&<div className="mt-3" aria-live="polite">
        <p className={audit.violations.length?'err':'okm'} role="status">{audit.violations.length?`Se encontraron ${audit.violations.length} tipos de problemas.`:'No se encontraron infracciones automáticas.'} {audit.passes} reglas pasaron; {audit.incomplete} requieren revisión manual.</p>
        {audit.violations.map(v=><details key={v.id} className="border border-line rounded-lg p-2 mt-2">
          <summary className="cursor-pointer font-bold">{v.help} · impacto {v.impact||'sin clasificar'} · {v.nodes.length} elementos</summary>
          <p className="text-xs mt-1">Regla: {v.id}</p>
          <ul className="list-disc pl-5 text-xs">{v.nodes.slice(0,8).map((target,i)=><li key={i}><code>{target}</code></li>)}</ul>
        </details>)}
      </div>}
    </section>
    <button className="btn mt-4" onClick={()=>{setHandsFreeMode(false);stopVoicePlayback();reset();toast('✔ Accesibilidad restablecida')}}>Restablecer todo</button>
  </Modal>
}
