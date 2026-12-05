import { useLayoutEffect, useRef } from 'react'
import VoiceAssistant from './VoiceAssistant'

let dialogOpener=null

/** Diálogo accesible: role=dialog, foco atrapado, Escape cierra y el foco vuelve al origen */
export default function Modal({t,x,drawer,children}){
  const r=useRef()
  useLayoutEffect(()=>{
    if(!dialogOpener)dialogOpener=document.activeElement
    r.current.focus({preventScroll:true})
    const k=e=>{
      if(e.key==='Escape'){e.preventDefault();x()}
      if(e.key==='Tab'){
        const f=[...r.current.querySelectorAll('button:not(:disabled),input:not(:disabled):not([type="hidden"]),select:not(:disabled),textarea:not(:disabled),summary,a[href],[tabindex]:not([tabindex="-1"])')]
          .filter(n=>n.getClientRects().length&&!n.closest('[aria-hidden="true"],[inert]')&&getComputedStyle(n).visibility!=='hidden')
        const cur=document.activeElement
        if(!f.length){e.preventDefault();r.current.focus();return}
        const a=f[0],z=f[f.length-1]
        if(!r.current.contains(cur)||cur===r.current){e.preventDefault();(e.shiftKey?z:a).focus()}
        else if(e.shiftKey&&cur===a){e.preventDefault();z.focus()}
        else if(!e.shiftKey&&cur===z){e.preventDefault();a.focus()}
      }
    }
    document.addEventListener('keydown',k)
    return()=>{
      document.removeEventListener('keydown',k)
      requestAnimationFrame(()=>{
        if(document.querySelector('[role="dialog"][aria-modal="true"]'))return
        const prev=dialogOpener
        dialogOpener=null
        if(document.activeElement!==document.body)return
        if(prev?.isConnected&&prev!==document.body&&!prev.disabled&&prev.getClientRects().length)prev.focus()
        else document.getElementById('main')?.focus()
      })
    }
  },[])
  return <div className={'fixed inset-0 bg-black/60 z-50 flex items-center p-4 '+(drawer?'justify-end !p-0':'justify-center')} onClick={e=>e.target===e.currentTarget&&x()}>
    <div ref={r} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="modal-title" className={'bg-surface text-ink border-[3px] border-line w-full max-w-xl overflow-auto p-4 outline-none '+(drawer?'h-full rounded-l-2xl':'rounded-2xl max-h-[92vh]')}>
      <div className="flex justify-between items-center mb-2"><h2 id="modal-title" className="text-xl font-extrabold">{t}</h2><button className="w-10 h-10 rounded-lg bg-soft text-ink border-2 border-line" onClick={x} aria-label="Cerrar">✕</button></div>
      <VoiceAssistant inDialog/>
      {children}
    </div>
  </div>
}
