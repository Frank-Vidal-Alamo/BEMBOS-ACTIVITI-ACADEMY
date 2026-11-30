import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { LOC } from '../data/locales'
import Modal from './Modal'
import AppIcon from './AppIcon'

export default function AddressModal(){
  const{ad,m,setAd,setM,toast}=useStore()
  const[ty,setTy]=useState(m?.type||ad?.type||'delivery'),[tx,setTx]=useState(ad?.type==='delivery'?ad.text:''),[lc,setLc]=useState(m?.local||ad?.local||LOC[0][1]),[er,setEr]=useState('')
  const save=()=>{
    if(ty==='delivery'){
      if(tx.trim().length<8||!/\d/.test(tx))return setEr('Ingresa calle y número, por ejemplo: Av. Larco 461, Miraflores.')
      setAd({type:'delivery',text:tx.trim()})
    }else setAd({type:'retiro',text:lc,local:lc})
    toast('✔ Dirección guardada');setM(null)
  }
  return <Modal t="Elige tu dirección" x={()=>setM(null)}>
    <form onSubmit={e=>{e.preventDefault();save()}}>
    <div className="flex gap-2 my-2" role="radiogroup" aria-label="Tipo de despacho">
      <button type="button" className="chip inline-flex items-center gap-1.5" role="radio" aria-checked={ty==='delivery'} aria-pressed={ty==='delivery'} onClick={()=>setTy('delivery')}><AppIcon name="Bike" size={16}/>Delivery</button>
      <button type="button" className="chip inline-flex items-center gap-1.5" role="radio" aria-checked={ty==='retiro'} aria-pressed={ty==='retiro'} onClick={()=>setTy('retiro')}><AppIcon name="Store" size={16}/>Retiro en tienda</button>
    </div>
    {ty==='delivery'
      ?<><label htmlFor="ad" className="font-bold text-sm">Dirección</label><input id="ad" className="field" value={tx} onChange={e=>setTx(e.target.value)} aria-invalid={!!er} aria-describedby="ader"/></>
      :<><label htmlFor="lc" className="font-bold text-sm">Local</label><select id="lc" className="field" value={lc} onChange={e=>setLc(e.target.value)}>{LOC.map(l=><option key={l[0]}>{l[1]}</option>)}</select></>}
    <p id="ader" className="err my-2" role="alert">{er&&'⚠ '+er}</p>
    <button className="btn" type="submit">Guardar</button>
    </form>
  </Modal>
}
