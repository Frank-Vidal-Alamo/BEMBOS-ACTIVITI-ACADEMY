import { useStore } from '../../context/StoreContext'
import { useVoice } from '../../context/VoiceContext'
import { money } from '../../data/products'
import AppIcon from '../AppIcon'

const tabs=[
  ['home','Inicio','House'],['menu','Carta','UtensilsCrossed'],
  ['assistant','Asistente','Mic'],['cart','Carrito','ShoppingCart'],['login','Cuenta','UserRound'],
]

export default function MobileNavigation(){
  const {view,q,m,cart,sub,go,setM,setVf,busy}=useStore()
  const {handsFree,setAssistantOpen}=useVoice()
  if(view==='product'||view==='checkout')return null
  const units=cart.reduce((total,line)=>total+line.q,0)
  const active=m?.t==='assistant'||m?.t==='cart'?m.t:q.trim()||view==='cat'?'menu':view
  const select=key=>{
    if(key==='assistant'){setAssistantOpen(true);setM({t:'assistant'});return}
    if(key==='cart'){setM({t:'cart'});return}
    if(key==='menu')setVf('all')
    go(key)
  }
  return <nav className="mobile-nav" aria-label="Navegación móvil">
    {tabs.map(([key,label,icon])=><button key={key} type="button" onClick={()=>select(key)} disabled={busy}
      className={key==='assistant'?'mobile-nav__assistant':undefined}
      aria-current={active===key?'page':undefined}
      aria-label={key==='cart'?'Carrito, '+units+' '+(units===1?'producto':'productos')+', '+money(sub):key==='assistant'&&handsFree?'Asistente, voz activa':undefined}>
      <span>{label}{' '}</span>
      <span className="mobile-nav__icon">
        <AppIcon name={icon} size={20}/>
        {key==='cart'&&units>0&&<span className="mobile-nav__count" aria-hidden="true">{units}</span>}
        {key==='assistant'&&handsFree&&<span className="mobile-nav__count" aria-hidden="true">Voz</span>}
      </span>
    </button>)}
  </nav>
}
