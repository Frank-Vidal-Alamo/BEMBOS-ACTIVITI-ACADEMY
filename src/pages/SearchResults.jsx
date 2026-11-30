import { useStore } from '../context/StoreContext'
import { P, norm } from '../data/products'
import ProductCard from '../components/ProductCard'
import Empty from '../components/Empty'

export default function SearchResults(){
  const{q,setQ}=useStore()
  const n=norm(q.trim()),res=P.filter(p=>norm(p.n+' '+p.d+' '+p.ing.join(' ')).includes(n))
  return <div className="max-w-6xl mx-auto p-4">
    <div className="flex justify-between items-center"><h1 className="text-2xl font-extrabold my-3">Resultados para “{q}”</h1><button className="ghost" onClick={()=>setQ('')}>Limpiar búsqueda</button></div>
    <p className="sr-only" role="status">{res.length} resultados</p>
    {res.length?<div className="grid-p">{res.map(p=><ProductCard key={p.id} p={p}/>)}</div>:<Empty icon="Search" t="No encontramos productos con esa búsqueda." b="Limpiar búsqueda" f={()=>setQ('')}/>}
  </div>
}
