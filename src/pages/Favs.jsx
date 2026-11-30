import { useStore } from '../context/StoreContext'
import { P } from '../data/products'
import ProductCard from '../components/ProductCard'
import Empty from '../components/Empty'

export default function Favs(){
  const{favs,go}=useStore()
  return <div className="max-w-6xl mx-auto p-4"><h1 className="text-3xl font-extrabold my-3">Mis favoritos</h1>
    {favs.length?<div className="grid-p">{P.filter(p=>favs.includes(p.id)).map(p=><ProductCard key={p.id} p={p}/>)}</div>
      :<Empty icon="Heart" t="Aún no tienes favoritos. Toca el corazón de un producto." b="Ver menú" f={()=>go('menu')}/>}
  </div>
}
