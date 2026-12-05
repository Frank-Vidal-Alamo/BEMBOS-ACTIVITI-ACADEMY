import ProductCard from './ProductCard'
import Empty from './Empty'
export default function Section({title,list,right}){
  return <section aria-label={title}>
    <div className="flex justify-between items-center"><h2 className="text-xl font-extrabold my-3 [overflow-wrap:anywhere]">{title}</h2>{right}</div>
    {list.length?<div className="grid-p">{list.map(p=><ProductCard key={p.id} p={p}/>)}</div>:<Empty icon="Sandwich" t="No hay productos en esta sección."/>}
  </section>
}
