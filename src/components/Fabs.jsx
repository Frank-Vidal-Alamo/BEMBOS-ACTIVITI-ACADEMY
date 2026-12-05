import { useStore } from '../context/StoreContext'
import { useVoice } from '../context/VoiceContext'
import AppIcon from './AppIcon'

export default function Fabs(){
  const{setM}=useStore(),{handsFree,vst,assistantOpen,setHandsFreeMode}=useVoice()
  return <div className="floating-access-controls">
    {handsFree&&!assistantOpen&&<button type="button" className="floating-access-controls__access inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-3 py-2 text-sm font-extrabold shadow-lg" onClick={()=>setHandsFreeMode(false)}>
      <AppIcon name="MicOff" size={19}/>Detener escucha continua
    </button>}
    <button id="open-accessibility" className="floating-access-controls__access inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-2 px-3 py-2 text-sm font-extrabold shadow-lg focus-visible:outline-4" onClick={()=>setM({t:'a11y'})} aria-label={`Abrir accesibilidad (Alt + A)${handsFree?', escucha continua activa':''}${vst.startsWith('error')?', hay un aviso de voz':''}`}>
      <AppIcon name="Accessibility" size={19}/>
      <span>Accesibilidad</span>
      {handsFree&&<span className="floating-access-controls__voice-status"><AppIcon name="Mic" size={15}/> Voz activa</span>}
      {vst.startsWith('error')&&<AppIcon name="CircleAlert" size={16} aria-hidden="true"/>}
    </button>
  </div>
}
