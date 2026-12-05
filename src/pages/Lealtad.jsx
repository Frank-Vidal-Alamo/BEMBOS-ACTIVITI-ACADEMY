import { useStore } from '../context/StoreContext'
import Empty from '../components/Empty'
import AppIcon from '../components/AppIcon'

const R=[[100,'Papas gratis (S/\u00a05 dscto.)','PAPAS5'],[250,'15% de descuento','LEAL15']]
export default function Lealtad(){
  const{user,loy,setLoy,go,toast}=useStore()
  const pts=Math.max(0,loy.e-loy.s)
  if(!user)return <div className="max-w-6xl mx-auto p-4"><h1 className="text-3xl font-extrabold my-3">Programa Lealtad</h1><Empty icon="Star" t="Inicia sesión para acumular puntos." b="Iniciar sesión" f={()=>go('login')}/></div>
  return <div className="max-w-6xl mx-auto p-4">
    <h1 className="text-3xl font-extrabold my-3">Programa Lealtad</h1>
    <p className="inline-flex items-center gap-2 text-2xl my-3"><AppIcon name="Star" size={24}/><b>{pts}</b> puntos <span className="text-sm text-muted">(1 punto por cada S/\u00a01 comprado)</span></p>
    <div className="grid-p">{R.map(([c,n,k])=><div key={k} className="card"><b>{n}</b><span>{c} puntos</span>
      <button className="btn" disabled={pts<c} onClick={()=>{setLoy({...loy,s:loy.s+c});toast('✔ Canjeado. Usa el cupón '+k+' en tu carrito')}}>{pts>=c?'Canjear':'Te faltan '+(c-pts)+' puntos'}</button></div>)}</div>
  </div>
}
