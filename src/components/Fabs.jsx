import { useStore } from '../context/StoreContext'
import { useVoice } from '../context/VoiceContext'
import AppIcon from './AppIcon'

export default function Fabs(){
  const{setM}=useStore(),{handsFree,vst}=useVoice()
  const c='bg-sun text-black border-[3px] border-black rounded-full px-4 py-2 font-extrabold shadow-lg'
  return <div className="fixed right-3 bottom-3 z-30 flex flex-col items-end gap-2">
    <button className={c+' inline-flex items-center gap-2'} onClick={()=>setM({t:'a11y'})} aria-label={`Abrir accesibilidad (Alt + A). Escucha por voz ${handsFree?'activada':'desactivada'}`}>
      <AppIcon name={vst.startsWith('error')?'CircleAlert':'Accessibility'} size={19}/>
      Accesibilidad{handsFree&&<span className="text-xs">· Voz activa</span>}
    </button>
  </div>
}
