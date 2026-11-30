import { useEffect, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { STEPS } from '../data/locales'
import { money } from '../data/products'
import Modal from './Modal'
import Empty from './Empty'
import AppIcon from './AppIcon'

export default function TrackingModal(){
  const{orders,step,setM,go}=useStore()
  const o=orders[0],[auto,setAuto]=useState(false)
  useEffect(()=>{if(!auto||!o||o.s>=3)return;const i=setInterval(()=>step(1),3500);return()=>clearInterval(i)},[auto,o&&o.s])
  return <Modal t="Sigue tu pedido" x={()=>setM(null)}>
    {!o?<Empty icon="Bike" t="Aún no tienes pedidos en esta sesión." b="Ir al menú" f={()=>go('menu')}/>:<>
      <p>Código: <b>{o.code}</b> · {money(o.total)}</p>
      <ol className="my-3" aria-label="Etapas del pedido">{STEPS.map((s,i)=>
        <li key={i} aria-current={i===o.s?'step':undefined} className={'flex items-center gap-3 p-2 my-2 rounded-xl border-2 '+(i<o.s?'border-ok':i===o.s?'border-brand bg-soft font-extrabold':'border-line')}>
          <AppIcon name={s[0]} size={20}/>{s[1]} — {i<o.s?'completado':i===o.s?'actual':'pendiente'}</li>)}</ol>
      <div className="flex gap-2"><button className="btn" disabled={o.s>=3} onClick={()=>step(1)}>Avanzar etapa</button><button className="ghost" disabled={o.s<=0} onClick={()=>step(-1)}>Retroceder</button></div>
      <label className="block my-3"><input type="checkbox" className="w-auto mr-2" checked={auto} onChange={()=>setAuto(!auto)}/>Simular en vivo</label>
    </>}
  </Modal>
}
