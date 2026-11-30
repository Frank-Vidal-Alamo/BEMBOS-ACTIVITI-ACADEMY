import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import Modal from './Modal'

export default function RentModal(){
  const{setM}=useStore()
  const[f,setF]=useState({n:'',e:'',d:'',m:''}),[er,setEr]=useState({}),[ok,setOk]=useState(false)
  const send=()=>{
    const z={}
    if(f.n.trim().length<3)z.n='Escribe tu nombre completo.'
    if(!/^\S+@\S+\.\S+$/.test(f.e))z.e='Correo no válido.'
    if(!f.d.trim())z.d='Indica el distrito.'
    if(!(+f.m>0))z.m='Ingresa los m² del local.'
    setEr(z);if(!Object.keys(z).length)setOk(true)
  }
  const F=(k,l,t='text')=><div key={k}><label htmlFor={'r'+k} className="font-bold text-sm block mt-2">{l}</label>
    <input id={'r'+k} type={t} className="field" value={f[k]} onChange={e=>setF({...f,[k]:e.target.value})} aria-invalid={!!er[k]}/><div className="err" role="alert">{er[k]&&'⚠ '+er[k]}</div></div>
  return <Modal t="Alquila tu local" x={()=>setM(null)}>
    {ok?<p className="okm" role="status">✔ ¡Gracias, {f.n}! Te contactaremos al {f.e} en 48 horas.</p>
      :<form onSubmit={e=>{e.preventDefault();send()}}>{F('n','Nombre')}{F('e','Correo','email')}{F('d','Distrito')}{F('m','Metros cuadrados','number')}<button className="btn mt-3" type="submit">Enviar propuesta</button></form>}
  </Modal>
}
