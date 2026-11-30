import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { INFO } from '../data/locales'
import Modal from './Modal'

export default function InfoModal({k}){
  const{setM}=useStore(),[n,t]=INFO[k],[d,setD]=useState(''),[ok,setOk]=useState(false)
  return <Modal t={n} x={()=>setM(null)}>
    <p>{t}</p>
    {k==='reclamos'&&(ok?<p className="okm mt-3" role="status">✔ Reclamo registrado. Código R-{Date.now().toString().slice(-6)}</p>:<>
      <label htmlFor="rd" className="font-bold text-sm block mt-3">Detalle</label>
      <textarea id="rd" rows="4" className="field" value={d} onChange={e=>setD(e.target.value)}/>
      <p className="err" role="alert">{d&&d.trim().length<10?'⚠ Describe con al menos 10 caracteres.':''}</p>
      <button className="btn mt-2" disabled={d.trim().length<10} onClick={()=>setOk(true)}>Enviar reclamo</button></>)}
  </Modal>
}
