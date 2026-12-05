import { useEffect, useRef, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { useVoice } from '../context/VoiceContext'
import { availabilityLocation, cartAvailability, pickupFor, pickupLocations as PICKUP_LOCALES } from '../data/availability'
import { money, norm, P } from '../data/products'
import AppIcon from '../components/AppIcon'
import {
  formatCardNumber, isValidCardNumber, isValidEmail, isValidExpiry, isValidSecurityCode
} from './checkoutValidation'

const LIMA_CENTER={lat:-12.1211,lon:-77.0297}
const AREAS=[
  {name:'miraflores',label:'Miraflores',lat:-12.1211,lon:-77.0297},
  {name:'la molina',label:'La Molina',lat:-12.0853,lon:-76.9365},
  {name:'los olivos',label:'Los Olivos',lat:-11.976,lon:-77.0708},
  {name:'san isidro',label:'San Isidro',lat:-12.0977,lon:-77.0365},
  {name:'surco',label:'Surco',lat:-12.1464,lon:-76.9917}
]
const STEPS=['Mi pedido','Envío','Revisa y confirma tu compra']
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value))
const mapUrl=({lat,lon})=>{
  const box=[lon-.009,lat-.006,lon+.009,lat+.006].join(',')
  return `https://www.openstreetmap.org/export/embed.html?bbox=${box}&layer=mapnik`
}

function CheckoutStepper({step,furthest,onChange,disabled=false}){
  return <nav aria-label="Pasos de compra" className="checkout-progress">
    {STEPS.map((title,index)=>{
      const number=index+1,done=number<step,active=number===step,available=number<=furthest
      return <div key={title} className={'checkout-progress__item '+(done?'is-complete ':'')+(active?'is-active':'')}>
        {index>0&&<span aria-hidden="true" className={'checkout-progress__line '+(done?'is-complete':'')}/>}
        <button type="button" className="checkout-progress__button" aria-current={active?'step':undefined} disabled={!available||disabled} onClick={()=>onChange(number)}>
          <span className="checkout-progress__circle">{done?<AppIcon name="Check" size={17}/>:number}</span>
          <span className="checkout-progress__label">{title}</span>
          {done&&<span className="checkout-progress__done">Completado</span>}
        </button>
      </div>
    })}
  </nav>
}

function PurchaseSummary({store}){
  const count=store.cart.reduce((total,line)=>total+line.q,0)
  return <aside className="checkout-summary" aria-labelledby="checkout-summary-title">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h2 id="checkout-summary-title" className="text-xl font-extrabold">Resumen de compra</h2>
        <p className="mt-1 text-sm text-muted">{count} {count===1?'producto':'productos'}</p>
      </div>
      <button type="button" className="ghost inline-flex shrink-0 items-center gap-1" disabled={store.busy} onClick={()=>store.setM({t:'cart'})}>
        <AppIcon name="Pencil" size={15}/>Editar
      </button>
    </div>
    <ul className="checkout-summary__items" aria-label="Productos incluidos">
      {store.cart.map(line=>{
        const product=P.find(item=>item.id===line.id)
        return <li key={line.k} className="checkout-summary__item">
          <img src={product?.image||'/products/burger-combo.jpg'} alt="" className="checkout-summary__image"/>
          <div className="min-w-0 flex-1">
            <p className="font-extrabold leading-tight">{line.n}</p>
            <p className="mt-1 text-sm text-muted">Cantidad: {line.q}</p>
            <details className="checkout-summary__details">
              <summary>Ver detalles</summary>
              <p>{line.o||'Producto estándar'}</p>
              {line.mode&&<p>Modalidad: {line.mode==='delivery'?'Delivery':'Retiro en tienda'}</p>}
            </details>
          </div>
          <span className="font-extrabold whitespace-nowrap">{money(line.u*line.q)}</span>
        </li>
      })}
    </ul>
    <dl className="checkout-summary__totals">
      <div><dt>Subtotal</dt><dd>{money(store.sub)}</dd></div>
      {store.disc>0&&<div><dt>Descuento</dt><dd>−{money(store.disc)}</dd></div>}
      <div><dt>Envío</dt><dd>{store.ship?money(store.ship):'Gratis'}</dd></div>
      <div className="checkout-summary__total"><dt>Total del pedido</dt><dd>{money(store.total)}</dd></div>
    </dl>
    <p className="mt-3 flex items-start gap-2 text-xs text-muted"><AppIcon name="ShieldCheck" size={16}/>No compartiremos los datos de tu tarjeta con el restaurante.</p>
  </aside>
}

function CheckoutPage(){
  const store=useStore()
  const{registerViewVoiceHandler}=useVoice()
  const{ad,user,cart,ship,total,completeCheckout,busy,setBusy,setAd}=store
  const[step,setStep]=useState(1)
  const[email,setEmail]=useState(user?.e||'')
  const[emailTouched,setEmailTouched]=useState(false)
  const[delivery,setDelivery]=useState(ad?.type||'delivery')
  const[address,setAddress]=useState(ad?.type==='delivery'?ad.text||'':'')
  const[reference,setReference]=useState(ad?.reference||'')
  const[coordinates,setCoordinates]=useState(ad?.coordinates||LIMA_CENTER)
  const[mapPoint,setMapPoint]=useState({x:50,y:50})
  const[mapLoaded,setMapLoaded]=useState(false)
  const[geoStatus,setGeoStatus]=useState('')
  const[mapNotice,setMapNotice]=useState('')
  const[localCode,setLocalCode]=useState(String(ad?.localCode||PICKUP_LOCALES.find(local=>local[1]===ad?.local)?.[0]||PICKUP_LOCALES[0][0]))
  const[method,setMethod]=useState('card')
  const[wallet,setWallet]=useState('Yape')
  const[card,setCard]=useState({number:'',name:'',expiry:'',cvv:''})
  const[approvalCode,setApprovalCode]=useState('')
  const[cashType,setCashType]=useState('efectivo')
  const[cashAmount,setCashAmount]=useState('')
  const[receiptType,setReceiptType]=useState('boleta')
  const[dni,setDni]=useState('')
  const[ruc,setRuc]=useState('')
  const[businessName,setBusinessName]=useState('')
  const[paymentError,setPaymentError]=useState('')
  const[paymentStatus,setPaymentStatus]=useState('')
  const[copyStatus,setCopyStatus]=useState('')
  const[errorStep2,setErrorStep2]=useState('')
  const[dragging,setDragging]=useState(false)
  const mapRef=useRef(null)
  const dragOrigin=useRef(LIMA_CENTER)
  const voiceHandlerRef=useRef(null)
  const lastDelivery=useRef(ad)
  const commitDelivery=data=>{
    lastDelivery.current=data
    setAd(data)
    return data
  }
  useEffect(()=>{
    if(!ad||ad===lastDelivery.current)return
    lastDelivery.current=ad
    setDelivery(ad.type)
    setErrorStep2('')
    if(ad.type==='retiro'){
      setLocalCode(availabilityLocation(ad)?.[0]||PICKUP_LOCALES[0][0])
    }else{
      setAddress(ad.text||'');setReference(ad.reference||'');setCoordinates(ad.coordinates||LIMA_CENTER)
      setMapPoint({x:50,y:50});setMapLoaded(false)
    }
  },[ad])

  const emailValid=isValidEmail(email)
  const selectedLocal=PICKUP_LOCALES.find(local=>String(local[0])===localCode)||PICKUP_LOCALES[0]
  const addressValid=delivery==='delivery'?address.trim().length>=8:Boolean(selectedLocal)
  const deliveryIssues=delivery==='retiro'?cartAvailability(cart,pickupFor(selectedLocal[0])):[]
  const step2Valid=Boolean(ad)&&addressValid&&ad.type===delivery&&!deliveryIssues.length
  const furthest=step===1?(emailValid?2:1):step===2?(step2Valid?3:2):3
  const cardValid=isValidCardNumber(card.number)&&card.name.trim().length>=3&&isValidExpiry(card.expiry)&&isValidSecurityCode(card.cvv)

  const persistDelivery=(type=delivery,nextAddress=address,nextCoords=coordinates,nextReference=reference)=>{
    if(type==='delivery'){
      const data={type,text:nextAddress,reference:nextReference,coordinates:nextCoords}
      return commitDelivery(data)
    }
    const data={type:'retiro',text:`${selectedLocal[1]} · ${selectedLocal[3]}`,local:selectedLocal[1],localCode:String(selectedLocal[0]),pickupAddress:selectedLocal[2]}
    return commitDelivery(data)
  }

  const chooseDelivery=type=>{
    setDelivery(type);setErrorStep2('')
    if(type==='delivery')persistDelivery('delivery')
    else persistDelivery('retiro')
  }

  const updateAddress=value=>{
    setAddress(value)
    const area=AREAS.find(item=>norm(value).includes(item.name))
    if(area){
      const next={lat:area.lat,lon:area.lon}
      if(next.lat!==coordinates.lat||next.lon!==coordinates.lon){
        setCoordinates(next);setMapPoint({x:50,y:50});setMapLoaded(false)
      }
      setMapNotice(`Mapa centrado en ${area.label}, Lima. Ajusta el pin si hace falta.`)
      persistDelivery('delivery',value,next,reference)
    }else persistDelivery('delivery',value,coordinates,reference)
  }

  const updateReference=value=>{
    setReference(value);persistDelivery('delivery',address,coordinates,value)
  }

  const chooseLocal=code=>{
    setLocalCode(String(code))
    setErrorStep2('')
    const local=PICKUP_LOCALES.find(item=>String(item[0])===String(code))
    if(local){
      const data={type:'retiro',text:`${local[1]} · ${local[3]}`,local:local[1],localCode:String(local[0]),pickupAddress:local[2]}
      commitDelivery(data)
    }
  }

  const fallbackToLima=()=>{
    const fallback={lat:-12.1211,lon:-77.0297}
    const fallbackAddress='Miraflores, Lima (ubicación de referencia)'
    setCoordinates(fallback);setMapPoint({x:50,y:50});setMapLoaded(false);setAddress(fallbackAddress)
    setReference('Ubicación referencial. Verifica y corrige el domicilio antes de confirmar.')
    commitDelivery({type:'delivery',text:fallbackAddress,reference:'Ubicación referencial',coordinates:fallback})
    setGeoStatus('No se pudo acceder al GPS. Mostramos una ubicación referencial en Miraflores; verifica el domicilio.')
  }

  const useCurrentLocation=()=>{
    if(!navigator.geolocation){fallbackToLima();return}
    setGeoStatus('Solicitando permiso de ubicación…')
    navigator.geolocation.getCurrentPosition(({coords})=>{
      const next={lat:coords.latitude,lon:coords.longitude}
      const label=`Ubicación actual (${coords.latitude.toFixed(5)}, ${coords.longitude.toFixed(5)})`
      setCoordinates(next);setMapPoint({x:50,y:50});setMapLoaded(false);setAddress(label)
      commitDelivery({type:'delivery',text:label,reference,coordinates:next})
      setGeoStatus('Ubicación actual seleccionada. Agrega una referencia del domicilio si lo necesitas.')
    },fallbackToLima,{enableHighAccuracy:true,timeout:10000,maximumAge:60000})
  }

  const coordsForPoint=(point,origin=coordinates)=>({
    lat:origin.lat+(50-point.y)*0.00012,
    lon:origin.lon+(point.x-50)*0.00016
  })

  const pointFromEvent=event=>{
    const bounds=mapRef.current?.getBoundingClientRect()
    if(!bounds)return {x:50,y:50}
    return {
      x:clamp(((event.clientX-bounds.left)/bounds.width)*100,5,95),
      y:clamp(((event.clientY-bounds.top)/bounds.height)*100,12,88)
    }
  }

  const moveMarker=event=>{
    if(!dragging)return
    setMapPoint(pointFromEvent(event))
  }

  const finishMarker=event=>{
    if(!dragging)return
    const point=pointFromEvent(event),next=coordsForPoint(point,dragOrigin.current)
    setCoordinates(next);setMapPoint({x:50,y:50});setMapLoaded(false);setDragging(false)
    setMapNotice('Punto de entrega actualizado. La dirección escrita sigue siendo la referencia principal.')
    persistDelivery('delivery',address,next,reference)
  }

  const nudgeMarker=(dx,dy)=>{
    const next={lat:coordinates.lat+dy*0.0003,lon:coordinates.lon+dx*0.0003}
    setCoordinates(next);setMapPoint({x:50,y:50});setMapLoaded(false)
    setMapNotice('Punto de entrega actualizado.')
    persistDelivery('delivery',address,next,reference)
  }

  const continueFromOrder=()=>{
    setEmailTouched(true)
    if(!emailValid)return
    setPaymentError('')
    setStep(2)
  }

  const continueFromDelivery=()=>{
    if(delivery==='delivery'&&address.trim().length<8){
      setErrorStep2('Ingresa una dirección más completa, por ejemplo: Av. Benavides 5350, Miraflores.')
      return
    }
    if(delivery==='retiro'&&!selectedLocal){
      setErrorStep2('Elige un local para preparar tu pedido.')
      return
    }
    if(deliveryIssues.length){
      setErrorStep2('Hay opciones agotadas en este local. Cambia de local o edita el carrito.')
      return false
    }
    persistDelivery()
    setErrorStep2('');setPaymentError('');setStep(3)
    return true
  }

  const goToStep=target=>{
    if(target===1){setStep(1);return}
    if(target===2&&emailValid){setStep(2);return}
    if(target===3&&emailValid&&step2Valid){continueFromDelivery();return}
  }

  const copyPaymentNumber=async()=>{
    try{
      if(!navigator.clipboard?.writeText)throw new Error('Clipboard no disponible')
      await navigator.clipboard.writeText('999 888 777')
      setCopyStatus('Número de pago copiado.')
    }catch{
      setCopyStatus('No se pudo copiar automáticamente. Selecciona y copia el número mostrado.')
    }
  }

  const formatExpiry=value=>{
    const digits=value.replace(/\D/g,'').slice(0,4)
    return digits.length>2?digits.slice(0,2)+'/'+digits.slice(2):digits
  }

  const validatePayment=()=>{
    if(store.stockIssues.length)return 'Hay opciones agotadas. Corrige el carrito antes de confirmar.'
    if(method==='card'&&!cardValid)return 'Revisa el número de tarjeta, titular, vencimiento y CVV.'
    if(method==='wallet'&&!/^\d{6}$/.test(approvalCode.trim()))return 'Ingresa el código de aprobación de 6 dígitos.'
    if(method==='delivery'&&cashType==='efectivo'&&Number(cashAmount)<total)return 'El monto recibido debe ser igual o mayor al total.'
    if(receiptType==='boleta'&&dni.trim()&&!/^\d{8}$/.test(dni.trim()))return 'El DNI debe tener 8 dígitos o déjalo vacío.'
    if(receiptType==='factura'&&(!/^\d{11}$/.test(ruc.trim())||businessName.trim().length<3))return 'Para la factura ingresa un RUC de 11 dígitos y una razón social.'
    return ''
  }

  const confirmPurchase=event=>{
    event.preventDefault()
    if(busy)return
    const issue=validatePayment()
    if(issue){setPaymentError(issue);setPaymentStatus('');return}
    setPaymentError('');setPaymentStatus('Procesando pago de demostración…');setBusy(true)
    window.setTimeout(()=>{
      setCard({number:'',name:'',expiry:'',cvv:''});setApprovalCode('');setCashAmount('');setDni('');setRuc('');setBusinessName('')
      const paymentMethod=method==='wallet'?wallet:method==='delivery'?(cashType==='efectivo'?'Efectivo contra entrega':'POS contra entrega'):'Tarjeta'
      const code=completeCheckout({email:email.trim(),paymentMethod,receiptType})
      if(!code)setPaymentStatus('No se pudo completar el pedido. Revisa tu carrito e inténtalo nuevamente.')
    },900)
  }

  voiceHandlerRef.current=(command,intent)=>{
    const spoken=norm(command)
    const success=message=>({message})
    const error=message=>({message,error:true})
    if(intent?.id==='checkout.next'){
      if(step===1){if(!emailValid)return error('Escribe un correo válido antes de continuar.');continueFromOrder();return success('Avanzando al paso de envío.')}
      if(step===2){
        if(deliveryIssues.length)return error('Hay opciones agotadas en este local. Corrige el carrito o cambia de local.')
        if(!step2Valid)return error('Completa la dirección o elige un local antes de continuar.')
        return continueFromDelivery()?success('Avanzando a revisar y confirmar la compra.'):error('Revisa la disponibilidad de tu pedido.')
      }
      return error('Estás en el último paso. Elige un método de pago o di “confirmar y pagar”.')
    }
    if(intent?.id==='checkout.previous'){
      if(step===3){setStep(2);return success('Volviendo al paso de envío.')}
      if(step===2){setStep(1);return success('Volviendo a los datos del pedido.')}
      return error('Ya estás en el primer paso del checkout.')
    }
    if(/^(?:mi )?correo(?: electronico)?(?: es)?\s+/.test(spoken)){
      const nextEmail=String(command).replace(/^(?:mi )?correo(?: electrónico)?(?: es)?\s+/i,'').trim()
      setEmail(nextEmail);setEmailTouched(true)
      return isValidEmail(nextEmail)?success('Correo actualizado a '+nextEmail+'.'):error('Ese correo no parece válido. Escríbelo con el formato nombre@correo.com.')
    }
    const addressMatch=String(command).match(/^(?:mi\s+)?direcci[oó]n(?:\s+es)?\s+(.+)/i)
    if(addressMatch){
      chooseDelivery('delivery');updateAddress(addressMatch[1].trim())
      return success('Dirección de delivery actualizada.')
    }
    if(/^(usar mi ubicacion actual|mi ubicacion)$/.test(spoken)){
      chooseDelivery('delivery');useCurrentLocation()
      return success('Solicitando tu ubicación actual. Si no está disponible, usaré una referencia de Lima para que puedas corregirla.')
    }
    if(/^(delivery|delivery a domicilio)$/.test(spoken)){chooseDelivery('delivery');return success('Delivery a domicilio seleccionado.')}
    if(/^(retiro|retiro en tienda|recoger en tienda)$/.test(spoken)){chooseDelivery('retiro');return success('Retiro en tienda seleccionado.')}
    if(intent?.id==='checkout.payment.card'){setMethod('card');return success('Pago con tarjeta seleccionado.')}
    if(intent?.id==='checkout.payment.wallet'){setMethod('wallet');setWallet(spoken.includes('plin')?'Plin':'Yape');return success('Pago con '+(spoken.includes('plin')?'Plin':'Yape')+' seleccionado.')}
    if(intent?.id==='checkout.payment.cash'){setMethod('delivery');setCashType('efectivo');return success('Pago en efectivo contra entrega seleccionado.')}
    if(/^(pos|pago con pos|pos contra entrega)$/.test(spoken)){setMethod('delivery');setCashType('pos');return success('Pago con POS contra entrega seleccionado.')}
    if(intent?.id==='checkout.confirm'){
      if(busy)return error('El pago de demostración ya se está procesando.')
      if(step!==3)return error('Primero completa los pasos del correo y envío.')
      const issue=validatePayment()
      if(issue)return error(issue)
      confirmPurchase({preventDefault:()=>{}})
      return success('Procesando pago de demostración. No se realizará un cobro real.')
    }
    return null
  }
  useEffect(()=>registerViewVoiceHandler((command,intent)=>voiceHandlerRef.current?.(command,intent)),[registerViewVoiceHandler])

  const cardErrors=emailTouched&&!emailValid
  const mapHref=`https://www.openstreetmap.org/?mlat=${coordinates.lat}&mlon=${coordinates.lon}#map=16/${coordinates.lat}/${coordinates.lon}`

  if(!cart.length)return <section className="mx-auto max-w-3xl p-4 sm:p-8">
    <div className="rounded-3xl border-2 border-line bg-card p-6 text-center">
      <AppIcon name="ShoppingCart" size={34} className="mx-auto"/>
      <h1 id="checkout-title" tabIndex={-1} className="mt-3 text-2xl font-extrabold outline-none">Tu carrito está vacío</h1>
      <p className="mt-2 text-muted">Agrega tus favoritos para iniciar el checkout.</p>
      <button type="button" className="btn mt-4" onClick={()=>store.go('menu')}>Ir al menú</button>
    </div>
  </section>

  return <div className="checkout-page">
    <div className="checkout-heading">
      <div>
        <p className="text-sm font-extrabold uppercase tracking-wide text-brand">Pedido de demostración</p>
        <h1 id="checkout-title" tabIndex={-1} className="mt-1 text-3xl font-extrabold outline-none">Completa tu pedido</h1>
        <p className="mt-1 text-sm text-muted">Checkout demostrativo: no se procesa ningún cobro real.</p>
      </div>
      <button type="button" className="ghost inline-flex items-center gap-2" disabled={busy} onClick={()=>store.setM({t:'cart'})}>
        <AppIcon name="ArrowLeft" size={17}/>Volver al carrito
      </button>
    </div>
    {store.stockIssues.length>0&&<div className="stock-alert" role="status">
      <p><b>Agotado en este local (simulación)</b></p>
      <p>{store.stockIssues.map(issue=>issue.line.n+': '+issue.label).join(' · ')}</p>
      <p>Cambia de local en Envío o vuelve al carrito para editar las opciones.</p>
    </div>}

    <CheckoutStepper step={step} furthest={furthest} onChange={goToStep} disabled={busy}/>

    <div className="checkout-layout">
      <div className="checkout-main">
        {step===1&&<section aria-labelledby="checkout-step-title" className="checkout-card">
          <div className="checkout-section-heading">
            <span className="checkout-section-icon"><AppIcon name="Mail" size={20}/></span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-brand">Paso 1</p>
              <h2 id="checkout-step-title" className="text-2xl font-extrabold">Mi pedido</h2>
              <p className="mt-1 text-sm text-muted">Identifícate para recibir el detalle y seguimiento de tu compra.</p>
            </div>
          </div>
          {user?.e&&<p className="mb-3 rounded-xl bg-soft p-3 text-sm">Sesión iniciada como <b>{user.n}</b>. Puedes usar otro correo si lo prefieres.</p>}
          <label htmlFor="checkout-email" className="mb-1 block text-sm font-extrabold">Correo electrónico</label>
          <input id="checkout-email" type="email" autoComplete="email" inputMode="email" className="field" placeholder="nombre@correo.com" value={email} onChange={event=>setEmail(event.target.value)} onBlur={()=>setEmailTouched(true)} aria-invalid={cardErrors} aria-describedby="checkout-email-hint checkout-email-error"/>
          <p id="checkout-email-hint" className="mt-2 text-sm text-muted">Lo usaremos para identificar tu perfil, notificar estados de compra, guardar el historial y facilitar futuras compras.</p>
          <p id="checkout-email-error" className="err mt-2" role="alert">{cardErrors?'Ingresa un correo válido, por ejemplo nombre@correo.com.':''}</p>
          <div className="mt-5 grid gap-2 sm:grid-cols-2" aria-label="Beneficios de identificarte">
            {['Notificaciones del pedido','Historial de compras','Perfil identificado','Compras más rápidas'].map(item=><p key={item} className="inline-flex items-center gap-2 text-sm"><AppIcon name="Check" size={16}/>{item}</p>)}
          </div>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <button type="button" className="btn" disabled={!emailValid} onClick={continueFromOrder}>Continuar a Envío<AppIcon name="ChevronRight" size={17}/></button>
          </div>
        </section>}

        {step===2&&<section aria-labelledby="checkout-step-title" className="checkout-card">
          <div className="checkout-section-heading">
            <span className="checkout-section-icon"><AppIcon name="MapPin" size={20}/></span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-brand">Paso 2</p>
              <h2 id="checkout-step-title" className="text-2xl font-extrabold">Envío</h2>
              <p className="mt-1 text-sm text-muted">Elige cómo quieres recibir tu pedido.</p>
            </div>
          </div>
          <div className="checkout-choice-grid" role="radiogroup" aria-label="Modalidad de entrega">
            <button type="button" role="radio" aria-checked={delivery==='delivery'} className={'checkout-choice '+(delivery==='delivery'?'is-selected':'')} onClick={()=>chooseDelivery('delivery')}>
              <AppIcon name="Bike" size={23}/><span><b>Delivery a domicilio</b><small>Recíbelo en tu dirección</small></span>{delivery==='delivery'&&<AppIcon name="CircleCheck" size={19}/>}
            </button>
            <button type="button" role="radio" aria-checked={delivery==='retiro'} className={'checkout-choice '+(delivery==='retiro'?'is-selected':'')} onClick={()=>chooseDelivery('retiro')}>
              <AppIcon name="Store" size={23}/><span><b>Retiro en tienda</b><small>Elige el local más conveniente</small></span>{delivery==='retiro'&&<AppIcon name="CircleCheck" size={19}/>}
            </button>
          </div>

          {delivery==='delivery'?<>
            <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
              <div className="min-w-0 w-full flex-1">
                <label htmlFor="checkout-address" className="mb-1 block text-sm font-extrabold">Dirección y distrito</label>
                <input id="checkout-address" className="field" autoComplete="street-address" value={address} onChange={event=>updateAddress(event.target.value)} placeholder="Av. Benavides 5350, Miraflores" aria-describedby="checkout-address-hint checkout-address-error"/>
              </div>
              <button type="button" className="btn inline-flex items-center justify-center gap-2" onClick={useCurrentLocation} disabled={geoStatus.startsWith('Solicitando')}>
                <AppIcon name="LocateFixed" size={17}/>{geoStatus.startsWith('Solicitando')?'Buscando…':'Usar mi ubicación actual'}
              </button>
            </div>
            <p id="checkout-address-hint" className="mt-2 text-xs text-muted">Puedes escribir calle, número y distrito o mover el pin en el mapa. El mapa es referencial.</p>
            <div id="checkout-address-error" className="sr-only" aria-live="polite">{address.trim().length<8?'Ingresa una dirección de al menos 8 caracteres.':''}</div>
            {geoStatus&&<p role="status" className="mt-2 flex items-start gap-2 rounded-xl bg-soft p-3 text-sm"><AppIcon name="MapPin" size={17}/>{geoStatus}</p>}
            <div className="mt-4 flex flex-wrap gap-2" aria-label="Distritos frecuentes">
              {AREAS.slice(0,3).map(area=><button type="button" key={area.name} className="chip" onClick={()=>updateAddress(address?`${address.split(',')[0]}, ${area.label}`:`${area.label}, Lima`)}>{area.label}</button>)}
            </div>
            <label htmlFor="checkout-reference" className="mb-1 mt-4 block text-sm font-extrabold">Referencia (opcional)</label>
            <input id="checkout-reference" className="field" value={reference} onChange={event=>updateReference(event.target.value)} placeholder="Departamento, referencia o indicaciones"/>

            <div className="checkout-map-shell mt-5">
              <div className="flex flex-wrap items-start justify-between gap-2 p-3">
                <div>
                  <h3 className="font-extrabold">Ubicación de entrega</h3>
                  <p className="text-xs text-muted">Mueve el pin con los botones, las flechas del teclado o arrastrándolo.</p>
                </div>
                <a className="link inline-flex items-center gap-1 text-sm text-brand" href={mapHref} target="_blank" rel="noreferrer"><AppIcon name="Navigation" size={15}/>Abrir mapa</a>
              </div>
              <div ref={mapRef} className="checkout-map" onPointerMove={moveMarker}>
                <div className="checkout-map__fallback" aria-hidden="true">
                  <span className="checkout-map__park">Parque</span><span className="checkout-map__street">Av. Principal</span><span className="checkout-map__district">Lima Metropolitana · vista referencial</span>
                </div>
                <iframe key={mapUrl(coordinates)} title="Mapa de OpenStreetMap, vista referencial" src={mapUrl(coordinates)} aria-hidden="true" tabIndex={-1} onLoad={()=>setMapLoaded(true)} className={'checkout-map__frame '+(mapLoaded?'is-loaded':'')}/>
                <button type="button" className="checkout-map__pin" style={{left:`${mapPoint.x}%`,top:`${mapPoint.y}%`}} aria-label="Pin de entrega. Arrastra para ajustar o usa las flechas del teclado." onPointerDown={event=>{dragOrigin.current=coordinates;setDragging(true);event.currentTarget.setPointerCapture(event.pointerId)}} onPointerUp={finishMarker} onPointerCancel={finishMarker} onKeyDown={event=>{const vectors={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};if(vectors[event.key]){event.preventDefault();nudgeMarker(...vectors[event.key])}}}>
                  <AppIcon name="MapPin" size={30}/>
                </button>
                <p className="checkout-map__coordinates" aria-live="polite">{coordinates.lat.toFixed(5)}, {coordinates.lon.toFixed(5)}</p>
              </div>
              <div className="checkout-map__controls flex flex-wrap gap-2 p-3" role="group" aria-label="Ajustar el pin">
                {[['Arriba',0,-1],['Abajo',0,1],['Izquierda',-1,0],['Derecha',1,0]].map(([label,x,y])=><button
                  type="button" className="ghost" key={label} onClick={()=>nudgeMarker(x,y)}>{label}</button>)}
              </div>
              {mapNotice&&<p className="px-3 pt-2 text-xs text-muted" role="status">{mapNotice}</p>}
            </div>
            <div className="checkout-delivery-estimate mt-4">
              <span className="inline-flex items-center gap-2"><AppIcon name="Clock3" size={18}/>Tiempo estimado: <b>25–35 min</b></span>
              <span>Envío: <b>{ship?money(ship):'Gratis'}</b></span>
            </div>
          </>:<div className="mt-5">
            <label htmlFor="checkout-pickup" className="mb-1 block text-sm font-extrabold">Local cercano</label>
            <select id="checkout-pickup" className="field" value={localCode} onChange={event=>chooseLocal(event.target.value)}>
              {PICKUP_LOCALES.map(local=><option key={local[0]} value={local[0]}>{local[1]} — {local[3]}</option>)}
            </select>
            <article className="mt-3 rounded-2xl border-2 border-line bg-soft p-4">
              <p className="font-extrabold">{selectedLocal[1]} · {selectedLocal[3]}</p>
              <p className="mt-1 text-sm">{selectedLocal[2]}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-muted"><AppIcon name="Clock3" size={16}/>Hoy, 11:00–23:00 · Recojo estimado: 20–30 min</p>
            </article>
          </div>}
          {errorStep2&&<p className="err mt-3 rounded-xl bg-soft p-3" role="alert">{errorStep2}</p>}
          <div className="mt-6 flex flex-wrap justify-between gap-3">
            <button type="button" className="ghost inline-flex items-center gap-2" onClick={()=>setStep(1)}><AppIcon name="ChevronLeft" size={17}/>Volver a Mi pedido</button>
            <button type="button" className="btn inline-flex items-center gap-2" onClick={continueFromDelivery}>Continuar a confirmar<AppIcon name="ChevronRight" size={17}/></button>
          </div>
        </section>}

        {step===3&&<form aria-labelledby="checkout-step-title" className="checkout-card" onSubmit={confirmPurchase}>
          <div className="checkout-section-heading">
            <span className="checkout-section-icon"><AppIcon name="CreditCard" size={20}/></span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wide text-brand">Paso 3</p>
              <h2 id="checkout-step-title" className="text-2xl font-extrabold">Revisa y confirma tu compra</h2>
              <p className="mt-1 text-sm text-muted">Elige cómo pagar y el tipo de comprobante.</p>
            </div>
          </div>
          <fieldset disabled={busy}>
            <legend className="mb-2 font-extrabold">Método de pago</legend>
            <div className="checkout-payment-options" role="radiogroup" aria-label="Método de pago">
              <button type="button" role="radio" aria-checked={method==='card'} className={'checkout-choice '+(method==='card'?'is-selected':'')} onClick={()=>setMethod('card')}><AppIcon name="CreditCard" size={21}/><span><b>Tarjeta</b><small>Visa · Mastercard · Amex</small></span>{method==='card'&&<AppIcon name="CircleCheck" size={18}/>}</button>
              <button type="button" role="radio" aria-checked={method==='wallet'} className={'checkout-choice '+(method==='wallet'?'is-selected':'')} onClick={()=>setMethod('wallet')}><AppIcon name="Wallet" size={21}/><span><b>Yape / Plin</b><small>Pago móvil</small></span>{method==='wallet'&&<AppIcon name="CircleCheck" size={18}/>}</button>
              <button type="button" role="radio" aria-checked={method==='delivery'} className={'checkout-choice '+(method==='delivery'?'is-selected':'')} onClick={()=>setMethod('delivery')}><AppIcon name="Banknote" size={21}/><span><b>Contra entrega</b><small>Efectivo o POS</small></span>{method==='delivery'&&<AppIcon name="CircleCheck" size={18}/>}</button>
            </div>
          </fieldset>

          {method==='card'&&<fieldset disabled={busy} className="mt-5 rounded-2xl border border-line p-4">
            <legend className="px-1 font-extrabold">Datos de la tarjeta</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2"><label htmlFor="card-number" className="mb-1 block text-sm font-bold">Número de tarjeta</label><input id="card-number" className="field" type="text" inputMode="numeric" autoComplete="cc-number" maxLength={23} placeholder="0000 0000 0000 0000" value={card.number} onChange={event=>setCard(value=>({...value,number:formatCardNumber(event.target.value)}))} aria-invalid={Boolean(card.number)&&!isValidCardNumber(card.number)}/></div>
              <div className="sm:col-span-2"><label htmlFor="card-name" className="mb-1 block text-sm font-bold">Nombre del titular</label><input id="card-name" className="field" autoComplete="cc-name" value={card.name} onChange={event=>setCard(value=>({...value,name:event.target.value}))} placeholder="Como aparece en la tarjeta"/></div>
              <div><label htmlFor="card-expiry" className="mb-1 block text-sm font-bold">Vencimiento</label><input id="card-expiry" className="field" type="text" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/AA" maxLength={5} value={card.expiry} onChange={event=>setCard(value=>({...value,expiry:formatExpiry(event.target.value)}))} aria-invalid={Boolean(card.expiry)&&!isValidExpiry(card.expiry)}/></div>
              <div><label htmlFor="card-cvv" className="mb-1 block text-sm font-bold">CVV</label><input id="card-cvv" className="field" type="password" inputMode="numeric" autoComplete="cc-csc" maxLength={4} value={card.cvv} onChange={event=>setCard(value=>({...value,cvv:event.target.value.replace(/\D/g,'').slice(0,4)}))} placeholder="3 o 4 dígitos"/></div>
            </div>
            <p className="mt-3 text-xs text-muted">Datos solo de demostración: no se envían ni guardan. No ingreses una tarjeta real.</p>
          </fieldset>}

          {method==='wallet'&&<fieldset disabled={busy} className="mt-5 rounded-2xl border border-line p-4">
            <legend className="px-1 font-extrabold">Paga con billetera móvil</legend>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Billetera móvil">
              {['Yape','Plin'].map(name=><button type="button" role="radio" key={name} aria-checked={wallet===name} className="chip" onClick={()=>setWallet(name)}>{wallet===name&&'✓ '}{name}</button>)}
            </div>
            <div className="mt-4 grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
              <div className="checkout-payment-reference" aria-label="Referencia demostrativa, no es un QR de cobro"><span>{wallet}</span><b>999 888 777</b><small>Referencia demo</small></div>
              <div><p className="font-extrabold">Número de pago</p><p className="mt-1 text-2xl font-black tracking-wider">999 888 777</p><button type="button" className="ghost mt-2 inline-flex items-center gap-2" onClick={copyPaymentNumber}><AppIcon name="Copy" size={16}/>Copiar número</button><p className="mt-2 text-xs text-muted">Referencia demostrativa; no genera un cobro real ni un QR bancario.</p></div>
            </div>
            <label htmlFor="approval-code" className="mb-1 mt-4 block text-sm font-bold">Código de aprobación (6 dígitos)</label>
            <input id="approval-code" className="field max-w-sm" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={approvalCode} onChange={event=>setApprovalCode(event.target.value.replace(/\D/g,'').slice(0,6))} placeholder="Ej. 123456"/>
            {copyStatus&&<p className="mt-2 text-sm" role="status">{copyStatus}</p>}
          </fieldset>}

          {method==='delivery'&&<fieldset disabled={busy} className="mt-5 rounded-2xl border border-line p-4">
            <legend className="px-1 font-extrabold">Pago al recibir</legend>
            <div className="flex flex-wrap gap-4">
              {['efectivo','pos'].map(type=><label key={type} className="inline-flex items-center gap-2 font-bold"><input type="radio" name="cash-type" checked={cashType===type} onChange={()=>setCashType(type)}/>{type==='efectivo'?'Efectivo':'POS inalámbrico'}</label>)}
            </div>
            {cashType==='efectivo'&&<div className="mt-3 max-w-sm"><label htmlFor="cash-amount" className="mb-1 block text-sm font-bold">¿Con cuánto pagarás?</label><div className="relative"><span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold">S/</span><input id="cash-amount" type="number" min={total} step="0.10" className="field pl-10" value={cashAmount} onChange={event=>setCashAmount(event.target.value)} placeholder={total.toFixed(2)}/></div>{Number(cashAmount)>=total&&<p className="okm mt-1" role="status">Vuelto estimado: {money(Number(cashAmount)-total)}</p>}</div>}
          </fieldset>}

          <fieldset disabled={busy} className="mt-6">
            <legend className="mb-2 font-extrabold">Comprobante</legend>
            <div className="flex flex-wrap gap-4">
              <label className="inline-flex items-center gap-2 font-bold"><input type="radio" name="receipt-type" checked={receiptType==='boleta'} onChange={()=>setReceiptType('boleta')}/>Boleta simple</label>
              <label className="inline-flex items-center gap-2 font-bold"><input type="radio" name="receipt-type" checked={receiptType==='factura'} onChange={()=>setReceiptType('factura')}/>Factura</label>
            </div>
            {receiptType==='boleta'
              ?<div className="mt-3 max-w-sm"><label htmlFor="checkout-dni" className="mb-1 block text-sm font-bold">DNI (opcional)</label><input id="checkout-dni" className="field" inputMode="numeric" maxLength={8} value={dni} onChange={event=>setDni(event.target.value.replace(/\D/g,'').slice(0,8))} placeholder="8 dígitos"/></div>
              :<div className="mt-3 grid gap-3 sm:grid-cols-2"><div><label htmlFor="checkout-ruc" className="mb-1 block text-sm font-bold">RUC</label><input id="checkout-ruc" className="field" inputMode="numeric" maxLength={11} value={ruc} onChange={event=>setRuc(event.target.value.replace(/\D/g,'').slice(0,11))} placeholder="11 dígitos"/></div><div><label htmlFor="checkout-business" className="mb-1 block text-sm font-bold">Razón Social</label><input id="checkout-business" className="field" value={businessName} onChange={event=>setBusinessName(event.target.value)} placeholder="Nombre o razón social"/></div></div>}
          </fieldset>

          <div className="mt-5 rounded-xl bg-soft p-3 text-sm">
            <p><b>Correo:</b> {email}</p>
            <p className="mt-1"><b>Entrega:</b> {ad?.text||'Selecciona una dirección'}</p>
            {ad?.reference&&<p className="mt-1"><b>Referencia:</b> {ad.reference}</p>}
          </div>
          {paymentError&&<p className="err mt-4 rounded-xl border border-alert p-3" role="alert">{paymentError}</p>}
          {paymentStatus&&<p className="mt-3 rounded-xl bg-soft p-3 text-sm" role="status" aria-live="polite">{paymentStatus}</p>}
          <div className="mt-6 flex flex-wrap justify-between gap-3">
            <button type="button" className="ghost inline-flex items-center gap-2" disabled={busy} onClick={()=>setStep(2)}><AppIcon name="ChevronLeft" size={17}/>Volver a Envío</button>
            <button type="submit" className="btn btn-sun inline-flex items-center justify-center gap-2" disabled={busy} aria-busy={busy}>
              {busy?<><span className="inline-block h-4 w-4 animate-spin rounded-full border-[3px] border-black border-t-transparent"/>Procesando pago…</>:<>Confirmar y pagar {money(total)}<AppIcon name="ShieldCheck" size={18}/></>}
            </button>
          </div>
          <p className="mt-3 text-center text-xs text-muted">Entorno demostrativo. No ingreses datos de pago reales; no se realiza ningún cargo.</p>
        </form>}
      </div>
      <PurchaseSummary store={store}/>
    </div>
  </div>
}

export default CheckoutPage
