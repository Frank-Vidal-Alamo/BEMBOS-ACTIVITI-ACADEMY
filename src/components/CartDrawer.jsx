import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { COUP, money, P } from '../data/products'
import Modal from './Modal'
import Empty from './Empty'
import AppIcon from './AppIcon'
import StockLocation from './StockLocation'
import { quickEditButtonId } from './mobile/QuickEditSheet'

export default function CartDrawer(){
  const S=useStore()
  const[cd,setCd]=useState(''),[er,setEr]=useState('')
  const apply=()=>{
    const k=cd.trim().toUpperCase(),o=COUP[k]
    if(!o)return setEr('Cupón inválido. Revisa el código o elige uno en Promos Exclusivas › Cupones.')
    if(o.min&&S.sub<o.min)return setEr('Este cupón requiere compras desde '+money(o.min)+'.')
    setEr('');S.setCoupon(k);S.toast('✔ Cupón aplicado: '+k)
  }
  const close=()=>S.setM(null)
  const count=S.cart.reduce((total,line)=>total+line.q,0)
  return <Modal t="Tu carrito" drawer x={close} initialFocusId={S.m?.focusKey&&quickEditButtonId(S.m.focusKey)}>
    <p className="text-sm text-muted mb-4">{count} {count===1?'producto':'productos'} · Revisa tu pedido antes de continuar.</p>
    {!S.cart.length
      ?<Empty icon="ShoppingCart" t="Tu carrito está vacío." b="Ver menú" f={()=>S.go('menu')}/>
      :<>
        <section aria-label="Productos en el carrito" className="space-y-3">
          {S.cart.map(line=>{
            const product=P.find(item=>item.id===line.id)
            const stock=S.stockIssues.filter(issue=>issue.line.k===line.k)
            const mode=S.ad?.type||line.mode
            return <article key={line.k} className="cart-line flex items-center gap-3 rounded-2xl border-2 border-line bg-card p-3">
              <div className="cart-line__image grid h-20 w-20 shrink-0 place-items-center rounded-xl bg-soft">
                {product?.image&&<img src={product.image} alt="" className="h-full w-full object-contain" loading="lazy"/>}
              </div>
              <div className="cart-line__description min-w-0 flex-1">
                <h3 className="font-extrabold leading-tight">{line.n}</h3>
                {line.o&&<p className="text-xs text-muted mt-1">{line.o}</p>}
                {mode&&<p className="text-xs text-muted mt-1">Modalidad: {mode==='delivery'?'Delivery':'Retiro en tienda'}</p>}
                <p className="text-sm text-muted mt-1">{money(line.u)} cada uno</p>
                <p className="font-extrabold mt-1">{money(line.u*line.q)}</p>
                {stock.length>0&&<p className="stock-alert">Agotado en este local: {stock.map(issue=>issue.label).join(', ')}.</p>}
              </div>
              <div className="cart-line__actions flex shrink-0 flex-col items-center gap-1">
                <div className="inline-flex items-center gap-2 rounded-xl border border-line p-1" role="group" aria-label={'Cantidad de '+line.n}>
                  <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface focus-visible:outline focus-visible:outline-2" aria-label={'Restar '+line.n} onClick={()=>S.qty(line.k,-1)}><AppIcon name="Minus" size={15}/></button>
                  <span className="min-w-5 text-center font-extrabold" aria-live="polite">{line.q}</span>
                  <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border border-line bg-surface focus-visible:outline focus-visible:outline-2" aria-label={'Sumar '+line.n} onClick={()=>S.qty(line.k,1)}><AppIcon name="Plus" size={15}/></button>
                </div>
                <button type="button" id={quickEditButtonId(line.k)} className="mobile-only btn cart-line__quick" disabled={!product}
                  aria-label={'Edición rápida de '+line.n} onClick={()=>S.setM({t:'quick-edit',lineKey:line.k})}><AppIcon name="Pencil" size={16}/>Edición rápida</button>
                <button type="button" className="ghost inline-flex items-center gap-1" disabled={!product} aria-label={'Editar '+line.n+' · Edición completa'} onClick={()=>S.startCartEdit(line,product)}><span className="cart-line__edit-desktop">Editar</span><span className="mobile-only cart-line__edit-mobile">Edición completa</span></button>
                <button type="button" className="inline-flex items-center gap-1 text-xs font-bold text-muted underline underline-offset-2" aria-label={'Eliminar '+line.n} onClick={()=>S.rm(line.k)}><AppIcon name="Trash2" size={14}/>Eliminar</button>
              </div>
            </article>
          })}
        </section>
        <section aria-labelledby="coupon-title" className="mt-5 rounded-2xl border border-line p-3">
          <h3 id="coupon-title" className="font-extrabold">¿Tienes un cupón?</h3>
          <form onSubmit={e=>{e.preventDefault();apply()}} className="mt-2">
            <label htmlFor="cp" className="sr-only">Código de cupón</label>
            <div className="flex gap-2"><input id="cp" className="field" value={cd} onChange={e=>setCd(e.target.value)} placeholder="BEMBOS10" aria-describedby="cer"/><button className="btn shrink-0" type="submit">Aplicar</button></div>
          </form>
          <div id="cer" className="err mt-1" role="alert">{er&&<span className="inline-flex items-start gap-1"><AppIcon name="TriangleAlert" size={15}/>{er}</span>}</div>
          {S.coupon&&<p className="okm mt-2">Cupón {S.coupon} aplicado. <button type="button" className="link text-xs text-brand" onClick={()=>S.setCoupon('')}>Quitar cupón</button></p>}
        </section>
        <section aria-labelledby="delivery-title" className="mt-3 rounded-2xl border border-line p-3">
          <div className="cart-delivery flex items-start justify-between gap-3">
            <div>
              <h3 id="delivery-title" className="font-extrabold">Entrega</h3>
              <p className="mt-1 inline-flex items-start gap-1 text-sm text-muted"><AppIcon name="MapPin" size={16}/>{S.ad?(S.ad.type==='delivery'?'Delivery a ':'Retiro en ')+S.ad.text:'Elige una dirección o local para continuar.'}</p>
            </div>
            <button type="button" className="ghost inline-flex shrink-0 items-center gap-1" onClick={()=>S.setM({t:'addr',returnTo:'cart'})}><AppIcon name="MapPin" size={15}/>{S.ad?'Cambiar':'Elegir'}</button>
          </div>
          {S.stockIssues.length>0&&<StockLocation/>}
        </section>
        <section aria-label="Resumen de compra" className="mt-3 rounded-2xl bg-soft p-4">
          <div className="flex justify-between gap-4 text-sm"><span>Subtotal</span><span>{money(S.sub)}</span></div>
          <div className="mt-2 flex justify-between gap-4 text-sm"><span>Descuento</span><span>−{money(S.disc)}</span></div>
          <div className="mt-2 flex justify-between gap-4 text-sm"><span>Delivery</span><span>{S.ship?money(S.ship):'Gratis'}</span></div>
          <div className="mt-3 flex justify-between gap-4 border-t border-line pt-3 text-xl font-extrabold"><span>Total</span><span>{money(S.total)}</span></div>
        </section>
        {S.stockIssues.length>0&&<p id="cart-stock-status" className="stock-alert" role="status">Disponibilidad simulada. Edita las líneas agotadas o cambia de local antes de pagar.</p>}
        <button type="button" className="btn btn-sun mt-4 w-full inline-flex items-center justify-center gap-2" disabled={S.busy||S.stockIssues.length>0} onClick={S.beginCheckout} aria-busy={S.busy} aria-describedby={S.stockIssues.length?'cart-stock-status':undefined}>
          Completar compra / Pagar<AppIcon name="ChevronRight" size={17}/>
        </button>
      </>}
    {S.undo&&<p role="status" className="cart-undo mt-3 rounded-xl border border-line p-3">Quitaste {S.undo.n}. <button type="button" className="link text-brand text-sm font-bold" onClick={S.restore}>Deshacer</button></p>}
  </Modal>
}
