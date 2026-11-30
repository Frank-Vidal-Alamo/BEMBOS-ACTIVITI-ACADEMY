import { useStore } from '../context/StoreContext'
import { P, COUP } from '../data/products'
import Section from '../components/Section'
import AppIcon from '../components/AppIcon'

const F=[['all','Todos'],['2','Promociones para 2'],['P','Promociones Personales'],['C','Promociones para Compartir'],['cup','Cupones']]
export default function Promos(){
  const{vf,setVf,setCoupon,toast}=useStore()
  const list=P.filter(p=>p.c==='promos'&&(vf==='all'||p.t===vf))
  return <div className="max-w-6xl mx-auto p-4">
    <h1 className="text-3xl font-extrabold my-3">Promos Exclusivas</h1>
    <div className="flex flex-wrap gap-2 my-2" role="group" aria-label="Filtrar promociones">{F.map(([k,l])=><button key={k} className="chip" aria-pressed={vf===k} onClick={()=>setVf(k)}>{l}</button>)}</div>
    {vf==='cup'
      ?<div className="grid-p">{Object.entries(COUP).filter(c=>c[0]!=='LEAL15').map(([k,c])=><div key={k} className="card"><b className="inline-flex items-center gap-2"><AppIcon name="TicketPercent" size={19}/>{k}</b><span>{c.t}</span><button className="btn inline-flex items-center justify-center gap-2" onClick={()=>{setCoupon(k);toast('✔ Cupón '+k+' listo en tu carrito')}}><AppIcon name="BadgePercent" size={17}/>Aplicar cupón</button></div>)}</div>
      :<Section title={F.find(z=>z[0]===vf)[1]} list={list}/>}
  </div>
}
