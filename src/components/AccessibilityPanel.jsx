import { useStore } from '../context/StoreContext'
import { useA11y } from '../context/A11yContext'
import { useVoice } from '../context/VoiceContext'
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
  const{setM,toast}=useStore(),{a,setA,reset,reading,audit,setAudit}=useA11y()
  const{handsFree,vst,fb,lastTranscript,setHandsFreeMode,stopVoicePlayback,assistantOpen,setAssistantOpen}=useVoice()
  const voiceStatus=fb|| (handsFree
    ?vst==='processing'?'Conectando con el micrófono…'
      :vst==='listening'?'Te estoy escuchando. Habla ahora; no hace falta volver a pulsar.'
        :'Escucha continua activa.'
    :'La escucha está apagada. Pulsa “Hablar con el asistente” y permite el micrófono cuando el navegador lo solicite.')
  const auditPage=async()=>{
    setAudit({status:'running'})
    setM(null)
    try{
      // Deja que React cierre el diálogo y habilite la página antes de medir.
      await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
      const{default:axe}=await import('axe-core')
      if(document.querySelector('[aria-modal="true"], [inert] #main'))throw new Error('Cierra el diálogo activo y vuelve a intentar.')
      const result=await axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice']}})
      setAudit({status:'complete',violations:result.violations.map(v=>({id:v.id,impact:v.impact,help:v.help,nodes:v.nodes.map(n=>n.target.join(', '))})),passes:result.passes.length,incomplete:result.incomplete.length,error:''})
    }catch(error){
      setAudit({status:'error',error:error instanceof Error?error.message:'No se pudo ejecutar axe-core.'})
    }finally{
      setM(current=>current??{t:'a11y'})
    }
  }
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
      <p className="mt-2 text-sm text-muted">Activa la escucha continua una vez; el asistente seguirá escuchando entre comandos hasta que la detengas. El navegador solicitará permiso para usar el micrófono.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn inline-flex min-h-11 items-center gap-2" aria-pressed={handsFree} onClick={()=>{
          const destination=window.matchMedia('(max-width:760px)').matches?{t:'assistant'}:null
          if(handsFree){setAssistantOpen(true);setM(destination);return}
          setHandsFreeMode(true)
          setAssistantOpen(true)
          setM(destination)
        }}>
          <AppIcon name="Mic" size={18}/>
          {handsFree?'Abrir asistente · escucha activa':'Hablar con el asistente'}
        </button>
        {handsFree&&<button type="button" className="ghost inline-flex min-h-11 items-center gap-2" onClick={()=>setHandsFreeMode(false)}>
          <AppIcon name="MicOff" size={18}/>Detener escucha
        </button>}
      </div>
      <p className="mt-2 text-sm text-muted">Activa la escucha una vez y espera a oír “Te estoy escuchando”. No necesitas pulsar el botón entre comandos. La lectura al puntero o al enfocar se pausa durante la escucha para no interrumpir las respuestas del asistente.</p>
      {!assistantOpen&&<p className="a11y-reader-status" role={vst.startsWith('error')?'alert':'status'} aria-live={vst.startsWith('error')?'assertive':'polite'}>
        {voiceStatus}
      </p>}
      {!assistantOpen&&lastTranscript&&<p className="mt-2 text-sm"><b>Última frase reconocida:</b> “{lastTranscript}”.</p>}
      <p className="mt-2 text-sm text-muted">Si el micrófono o el servicio de voz no está disponible, aquí aparecerá el motivo y podrás usar el campo de texto del asistente. Para combos similares, puedes decir “la primera”, “la segunda” o el nombre completo.</p>
      <p className="mt-2 text-sm text-muted">La lectura al enfocar y la velocidad se controlan desde el panel compacto del asistente de voz.</p>
      {!assistantOpen&&<p className="a11y-reader-status" role="status" aria-live="polite">{reading}</p>}
    </section>
    <section aria-labelledby="audit-title" className="mt-5 border-t border-line pt-4">
      <h3 id="audit-title" className="font-extrabold">Auditoría de accesibilidad</h3>
      <p className="text-sm text-muted">El panel se cerrará mientras axe-core comprueba la página y se abrirá con los resultados. Revisa manualmente los hallazgos.</p>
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
