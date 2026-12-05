import { useEffect, useRef, useState } from 'react'
import { useStore } from '../../context/StoreContext'
import { useVoice } from '../../context/VoiceContext'
import { openLineDraft } from '../../context/quickEdit'
import { availabilityLocation, configurationAvailability, optionUnavailable, productUnavailable } from '../../data/availability'
import { configurationDetails, configurationSteps } from '../../data/productConfiguration'
import { money, P } from '../../data/products'
import Modal from '../Modal'
import StockLocation from '../StockLocation'

export const quickEditButtonId=key=>'quick-edit-'+encodeURIComponent(key)

export default function QuickEditSheet({lineKey}){
  const store=useStore()
  const line=store.cart.find(item=>item.k===lineKey)
  const product=P.find(item=>item.id===line?.id)
  if(!product)return <Modal t="Edición rápida" presentation="sheet" assistant={false} x={()=>store.setM({t:'cart'})}>
    <p role="alert">El producto ya no está en el carrito.</p>
    <button type="button" className="btn" onClick={()=>store.setM({t:'cart'})}>Volver al carrito</button>
  </Modal>
  return <LineEditor product={product} original={line}/>
}

function LineEditor({product,original}){
  const store=useStore()
  const {handsFree,setHandsFreeMode}=useVoice()
  const [source]=useState(original)
  const [draft,setDraft]=useState(()=>openLineDraft(product,original))
  const [initial]=useState(()=>openLineDraft(product,original))
  const [proposedLocation,setProposedLocation]=useState(null)
  const [discard,setDiscard]=useState(false),[error,setError]=useState('')
  const discardButton=useRef(null),quantityInput=useRef(null),previousFocus=useRef(null)
  const steps=configurationSteps(product)
  const {options,missing,unitPrice}=configurationDetails(product,steps,draft.selection)
  const location=proposedLocation||store.ad
  const issues=configurationAvailability(location,product,draft.selection)
  const soldOut=productUnavailable(location,product.id)
  const validQuantity=Number.isSafeInteger(draft.quantity)&&draft.quantity>=1
  const changeLocation=next=>setProposedLocation(store.ad?.type==='retiro'&&availabilityLocation(store.ad)?.[0]===next.localCode?null:next)
  const dirty=Boolean(proposedLocation)||draft.quantity!==initial.quantity||JSON.stringify(draft.selection)!==JSON.stringify(initial.selection)
  const returnToCart=()=>store.setM({t:'cart',focusKey:original.k})
  const requestClose=()=>{
    if(dirty){
      if(!discard)previousFocus.current=document.activeElement
      setDiscard(true)
    }
    else returnToCart()
  }
  useEffect(()=>{
    if(discard)discardButton.current?.focus()
    else if(previousFocus.current){
      const target=previousFocus.current
      previousFocus.current=null
      if(target.isConnected&&!target.disabled&&target.getClientRects().length)target.focus()
      else quantityInput.current?.focus()
    }
  },[discard])
  const change=(step,id,checked)=>{
    setError('')
    if(!step.multiple){setDraft(current=>({...current,selection:{...current.selection,[step.key]:id}}));return}
    const selected=draft.selection[step.key]
    if(checked&&selected.length>=step.max){setError('Elige hasta '+step.max+' en '+step.title.toLowerCase()+'.');return}
    setDraft(current=>({...current,selection:{
      ...current.selection,[step.key]:checked?[...selected,id]:selected.filter(value=>value!==id),
    }}))
  }
  const save=event=>{
    event.preventDefault()
    if(!dirty||!validQuantity||issues.length||missing.length)return
    const outcome=store.saveQuickEdit(source,product,draft.selection,draft.quantity,proposedLocation)
    if(!outcome.ok)setError(outcome.error)
  }
  const total=validQuantity?Math.round(unitPrice*100)*draft.quantity/100:null
  const actions=discard?<div className="quick-edit__discard">
    <p role="status">Tienes cambios sin guardar.</p>
    <button type="button" ref={discardButton} className="ghost" onClick={()=>setDiscard(false)}>Seguir editando</button>
    <button type="button" className="btn" onClick={()=>{store.toast('Cambios descartados.');returnToCart()}}>Descartar cambios</button>
  </div>:<>
    <div className="quick-edit__total" role="status">
      <span>Total de la línea {total===null?'':money(total)}</span>
      <small>Anterior {money(original.u*original.q)} · {money(unitPrice)} por unidad</small>
    </div>
    <div className="quick-edit__buttons">
      <button type="button" className="ghost" onClick={requestClose}>Cancelar</button>
      <button type="submit" form="quick-edit-form" className="btn btn-sun"
        disabled={!dirty||!validQuantity||Boolean(issues.length||missing.length)}>Guardar cambios</button>
    </div>
  </>
  return <Modal t="Edición rápida" presentation="sheet" assistant={false} x={requestClose} actions={actions}>
    <div className="quick-edit__product">
      <img src={product.image} alt="" />
      <div><h3>{product.n}</h3><p className="text-sm text-muted">Precio base {money(product.p)}</p></div>
    </div>
    {handsFree&&<button type="button" className="ghost" onClick={()=>setHandsFreeMode(false)}>Detener voz</button>}
    {issues.length>0&&<div className="stock-alert" role="status">
      <p><b>Agotado en este local (simulación)</b></p>
      {issues.map(issue=><p key={issue.label}>{issue.label}{issue.alternatives.length>0&&': elige una alternativa disponible abajo.'}</p>)}
    </div>}
    <StockLocation value={location} onChange={changeLocation}/>
    <form id="quick-edit-form" className="quick-edit__form" onSubmit={save}>
      <label className="quick-edit__quantity">Cantidad
        <input ref={quantityInput} className="field" type="number" min="1" step="1" aria-invalid={!validQuantity} value={Number.isNaN(draft.quantity)?'':draft.quantity}
          onChange={event=>{setError('');setDraft(current=>({...current,quantity:event.target.valueAsNumber}))}}/>
      </label>
      {steps.map(step=>{
        const selected=draft.selection[step.key]
        const chosen=step.options.filter(option=>step.multiple?selected.includes(option.id):selected===option.id)
        return <details key={step.key} className="quick-edit__group">
          <summary><span>{step.title}</span><small>{chosen.map(option=>option.label).join(', ')||(step.required?'Por elegir':'Ninguna')}</small></summary>
          <fieldset>
            <legend className="sr-only">{step.title}</legend>
            {step.options.map(option=>{
              const checked=chosen.some(item=>item.id===option.id)
              const blocked=soldOut||optionUnavailable(location,product.id,step.key,option.id)
              return <label key={option.id} className="quick-edit__choice">
                <input type={step.multiple?'checkbox':'radio'} name={step.key} checked={checked}
                  disabled={blocked&&!(step.multiple&&checked)} onChange={event=>change(step,option.id,event.target.checked)}/>
                <span>{option.label} <small>{blocked?'Agotado en este local':option.price?'+'+money(option.price):'Incluido'}</small></span>
              </label>
            })}
          </fieldset>
        </details>
      })}
      <p className="quick-edit__summary">{options.length?options.map(option=>option.label).join(' · '):'Aún no hay opciones seleccionadas.'}</p>
      {error&&<p className="err" role="alert">{error}</p>}
    </form>
  </Modal>
}
