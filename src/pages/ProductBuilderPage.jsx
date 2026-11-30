import { useEffect, useRef, useState } from 'react'
import { useStore } from '../context/StoreContext'
import { useVoice } from '../context/VoiceContext'
import { canNavigateToStep, canOpenProductReview, continueProductStep } from './productFlow'
import { money, norm } from '../data/products'
import AppIcon from '../components/AppIcon'
import ReferenceImage from '../components/ReferenceImage'

const BURGER_IMAGES=['/products/burger-grill.jpg','/products/burger-classic.jpg','/products/burger-bacon.jpg']
const FRIES=[
  {id:'regular',label:'Papa Regular',price:0,image:'/products/fries.jpg',cm:8},
  {id:'medium',label:'Papa Mediana',price:2,image:'/products/fries.jpg',cm:10},
  {id:'large',label:'Papa Grande',price:4,image:'/products/fries.jpg',cm:12}
]
const DRINKS=[
  {id:'zero',label:'Inca Kola Zero personal',price:0,image:'/products/drink-inca.jpg',imageAlt:'Fotografía de una botella Inca Kola; la versión Zero puede variar.'},
  {id:'regular',label:'Gaseosa personal',price:0,image:'/products/drink-regular.jpg',imageAlt:'Vasos con bebidas frías y hielo en un restaurante, fotografía referencial.'},
  {id:'water',label:'Agua sin gas',price:1,image:'/products/drink-water.jpg',imageAlt:'Botella transparente de agua sin gas sobre fondo oscuro, fotografía referencial.'}
]
const SAUCES=[
  {id:'mayo',label:'Mayonesa Bembos',price:0,image:'/products/sauce-mayo.jpg',imageAlt:'Mayonesa cremosa servida en un cuenco de vidrio, fotografía referencial.'},
  {id:'ketchup',label:'Ketchup',price:0,image:'/products/sauce-ketchup.jpg',imageAlt:'Botellas de kétchup y salsa picante sobre una mesa, fotografía referencial.'},
  {id:'aji',label:'Ají Bembos',price:0,image:'/products/sauce-aji.jpg',imageAlt:'Selección de botellas de salsas picantes, fotografía referencial.'},
  {id:'tartara',label:'Salsa tártara',price:0,image:'/products/sauce-tartara.jpg',imageAlt:'Salsa tártara cremosa en un envase individual junto a pollo empanizado.'}
]
const EXTRAS=[
  {id:'cheese',label:'Queso extra',price:2,image:'/products/extra-cheese.svg'},
  {id:'bacon',label:'Tocino extra',price:3.5,image:'/products/extra-bacon.svg'},
  {id:'egg',label:'Huevo',price:2.5,image:'/products/extra-egg.svg'},
  {id:'fries',label:'Papas extra',price:3.5,image:'/products/extra-fries.svg'}
]
const EMPTY={burger:'',fries:'',drink:'',sauces:[],extras:[]}

function restoreBuilderSelection(steps,line){
  if(!line)return EMPTY
  const saved=line.selection
  return steps.reduce((selection,step)=>{
    const validIds=new Set(step.options.map(option=>option.id))
    const stored=saved?.[step.key]
    if(step.multiple){
      const ids=Array.isArray(stored)?stored.filter(id=>validIds.has(id)):[]
      if(ids.length){selection[step.key]=ids.slice(0,step.max);return selection}
    }else if(validIds.has(stored)){
      selection[step.key]=stored;return selection
    }
    const text=norm(line.o||'')
    const found=step.options.filter(option=>text.includes(norm(option.label)))
    if(step.multiple)selection[step.key]=found.slice(0,step.max).map(option=>option.id)
    else if(found[0])selection[step.key]=found[0].id
    return selection
  },{...EMPTY,sauces:[],extras:[]})
}

function voiceStepFor(steps,command,activeStep){
  const s=norm(command)
  let key
  if(/extra/.test(s)&&/queso|tocino|bacon|huevo|papas?/.test(s))key='extras'
  else if(/hamburguesa|burger/.test(s))key='burger'
  else if(/papas?|fritas/.test(s))key='fries'
  else if(/bebida|gaseosa|inca|kola|agua/.test(s))key='drink'
  else if(/salsa|mayonesa|mayo|ketchup|aji|tartara/.test(s))key='sauces'
  else if(/queso|tocino|bacon|huevo/.test(s))key='extras'
  return steps.find(step=>step.key===key)||(/regular|normal|mediana|mediano|grande/.test(s)?steps[activeStep]:null)
}

function voiceOptionFor(step,command){
  const s=norm(command),byId=id=>step.options.find(option=>option.id===id)
  if(step.key==='burger'||step.key==='fries'||step.key==='simple'){
    if(/grande|grandes/.test(s))return byId('large')
    if(/mediana|mediano|medianas|medianos/.test(s))return byId('medium')
    if(/regular|regulares|normal|normales|pequena|pequeno/.test(s))return byId('regular')
  }
  if(step.key==='drink'){
    if(/agua/.test(s))return byId('water')
    if(/inca|kola/.test(s))return byId('zero')
    if(/gaseosa|regular|normal/.test(s))return byId('regular')
  }
  if(step.key==='sauces'){
    if(/mayonesa|mayo/.test(s))return byId('mayo')
    if(/ketchup|catsup/.test(s))return byId('ketchup')
    if(/aji/.test(s))return byId('aji')
    if(/tartara/.test(s))return byId('tartara')
  }
  if(step.key==='extras'){
    if(/queso/.test(s))return byId('cheese')
    if(/tocino|bacon/.test(s))return byId('bacon')
    if(/huevo/.test(s))return byId('egg')
    if(/papas?/.test(s))return byId('fries')
  }
  return step.options.find(option=>s.includes(norm(option.label)))||null
}

function optionSet(p){
  const name=p.n.replace(/^Combo\s+/i,'').replace(/\s+Black$/i,'')
  const productName=name===p.n?'Hamburguesa':name
  const requiredBundle=['black','epica','combos','promos','menus'].includes(p.c)
  const requiredDrink=['black','combos','promos','menus'].includes(p.c)
  const burgers=[
    {id:'regular',label:`${productName} Regular`,price:0,image:BURGER_IMAGES[0],cm:11},
    {id:'medium',label:`${productName} Mediana`,price:3,image:BURGER_IMAGES[1],cm:13},
    {id:'large',label:`${productName} Grande`,price:6,image:BURGER_IMAGES[2],cm:15}
  ]
  return [
    {key:'burger',title:'Hamburguesa',options:burgers,required:true,multiple:false,max:1},
    {key:'fries',title:'Papas',options:FRIES,required:requiredBundle,multiple:false,max:1},
    {key:'drink',title:'Bebidas',options:DRINKS,required:requiredDrink,multiple:false,max:1},
    {key:'sauces',title:'Salsas',options:SAUCES,required:false,multiple:true,max:2},
    {key:'extras',title:'Extras',options:EXTRAS,required:false,multiple:true,max:2}
  ]
}

function FavoriteToggle({p}){
  const{fav,favs}=useStore()
  const selected=favs.includes(p.id)
  return <button type="button" className={'favorite-button '+(selected?'is-favorite':'')} aria-pressed={selected} aria-label={`${selected?'Quitar de':'Agregar a'} favoritos: ${p.n}`} onClick={()=>fav(p.id)}>
    <AppIcon name="Heart" size={19} fill={selected?'currentColor':'none'}/>
  </button>
}

function ProductHeading({p}){
  return <div className="product-builder__title">
    <h1 id="product-page-title" tabIndex={-1} className="text-2xl font-extrabold outline-none focus-visible:outline">{p.n}</h1>
    <FavoriteToggle p={p}/>
  </div>
}

function ProductBuilder({p}){
  const{add,setM,backFromProduct,cartEditItem,isEditingCartItem,ad}=useStore()
  const{registerProductVoiceHandler}=useVoice()
  const steps=optionSet(p)
  const[selection,setSelection]=useState(()=>restoreBuilderSelection(steps,cartEditItem?.id===p.id?cartEditItem:null)),[activeStep,setActiveStep]=useState(0)
  const[quantity,setQuantity]=useState(cartEditItem?.q||1),[error,setError]=useState(''),[review,setReview]=useState(false),[added,setAdded]=useState(false)
  const[viewer,setViewer]=useState(false),[cameraStatus,setCameraStatus]=useState('idle'),[cameraError,setCameraError]=useState('')
  const[focusSignal,setFocusSignal]=useState(0)
  const focusMode=useRef('panel'),panelRef=useRef(null),inputRefs=useRef({})
  const videoRef=useRef(null),streamRef=useRef(null),voiceHandlerRef=useRef(null)
  const editingLine=cartEditItem?.id===p.id?cartEditItem:null
  const dispatchMode=editingLine?.mode!==undefined?editingLine.mode:ad?.type
  const current=steps[activeStep]
  const selectedFor=step=>step.multiple?selection[step.key]:selection[step.key]?[selection[step.key]]:[]
  const optionFor=(step,id)=>step.options.find(option=>option.id===id)
  const countFor=step=>selectedFor(step).length
  const summaryFor=step=>{
    const selected=selectedFor(step).map(id=>optionFor(step,id)).filter(Boolean)
    if(!selected.length)return 'Por elegir'
    return selected.map(option=>`${option.label} (${option.price?`+${money(option.price)}`:'Incluido'})`).join(', ')
  }
  const unitPrice=p.p+steps.reduce((sum,step)=>sum+selectedFor(step).reduce((price,id)=>price+(optionFor(step,id)?.price||0),0),0)
  const chosen=key=>{const step=steps.find(item=>item.key===key);return optionFor(step,selection[key])}
  const selectedOptions=steps.flatMap(step=>selectedFor(step).map(id=>optionFor(step,id)).filter(Boolean))
  const previewBurger=chosen('burger'),previewFries=chosen('fries'),previewDrink=chosen('drink')
  const previewMain=previewBurger||{image:p.image,label:p.n}
  const burgerCm=previewBurger?.cm||11,friesCm=previewFries?.cm||8
  const details=selectedOptions.map(option=>option.label)

  useEffect(()=>{
    setSelection(restoreBuilderSelection(steps,editingLine))
    setActiveStep(0);setQuantity(editingLine?.q||1);setError('');setReview(false);setViewer(false);setAdded(false)
  },[p.id,editingLine?.k])

  useEffect(()=>{
    if(!focusSignal)return
    if(focusMode.current==='choice')inputRefs.current[steps[activeStep].key]?.focus()
    else panelRef.current?.focus()
  },[activeStep,focusSignal])

  useEffect(()=>()=>streamRef.current?.getTracks().forEach(track=>track.stop()),[])
  useEffect(()=>registerProductVoiceHandler(command=>voiceHandlerRef.current?.(command)),[registerProductVoiceHandler])

  const focusPanel=()=>{
    focusMode.current='panel'
    setFocusSignal(value=>value+1)
  }
  const focusChoice=()=>{
    focusMode.current='choice'
    setFocusSignal(value=>value+1)
  }
  const goToStep=index=>{
    setReview(false);setViewer(false);setError('')
    if(!canNavigateToStep(activeStep,index)){
      setError(`Completa primero el Paso ${activeStep+1}: ${steps[activeStep].title}.`)
      if(steps[activeStep].required&&!countFor(steps[activeStep]))focusChoice()
      else focusPanel()
      return
    }
    setActiveStep(index);focusPanel()
  }
  const continueStep=()=>{
    const result=continueProductStep(activeStep,steps.length,current.required,countFor(current))
    if(result.type==='invalid'){
      setError(`Selecciona una opción obligatoria en ${current.title.toLowerCase()} para continuar.`)
      focusChoice()
      return
    }
    setError('')
    if(result.type==='review'){setReview(true);focusPanel();return}
    setActiveStep(result.nextStep);focusPanel()
  }
  const previousStep=()=>{
    if(review){setReview(false);setAdded(false);focusPanel();return}
    if(viewer){stopCamera();setViewer(false);focusPanel();return}
    if(activeStep>0){setActiveStep(index=>index-1);setError('');focusPanel()}
  }
  const choose=(step,option,checked)=>{
    setError('');setAdded(false)
    if(!step.multiple){setSelection(value=>({...value,[step.key]:option.id}));return}
    const currentSelection=selection[step.key]
    if(currentSelection.includes(option.id)){
      setSelection(value=>({...value,[step.key]:value[step.key].filter(id=>id!==option.id)}))
      return
    }
    if(currentSelection.length>=step.max){
      setError(`Puedes elegir hasta ${step.max} opciones en ${step.title.toLowerCase()}.`)
      return
    }
    setSelection(value=>({...value,[step.key]:[...value[step.key],option.id]}))
  }
  const stopCamera=()=>{
    streamRef.current?.getTracks().forEach(track=>track.stop())
    streamRef.current=null
    if(videoRef.current)videoRef.current.srcObject=null
    setCameraStatus('idle')
  }
  const requestCamera=async()=>{
    setCameraError('')
    if(!navigator.mediaDevices?.getUserMedia){
      setCameraStatus('fallback')
      setCameraError('Este navegador no ofrece acceso a cámara. La comparación 2D sigue disponible.')
      return
    }
    setCameraStatus('loading')
    try{
      const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
      streamRef.current=stream
      if(!videoRef.current){stream.getTracks().forEach(track=>track.stop());streamRef.current=null;setCameraStatus('idle');return}
      videoRef.current.srcObject=stream
      setCameraStatus('active')
    }catch(error){
      setCameraStatus('fallback')
      setCameraError(error?.name==='NotAllowedError'
        ?'No se concedió permiso para la cámara. Puedes continuar con la vista 2D.'
        :'No fue posible iniciar la cámara. Puedes continuar con la vista 2D.')
    }
  }
  const addProduct=()=>{
    const missing=steps.find(step=>step.required&&!countFor(step))
    if(missing){
      setReview(false);setViewer(false);setActiveStep(steps.indexOf(missing))
      setError(`Selecciona una opción obligatoria en ${missing.title.toLowerCase()}.`)
      focusChoice()
      return false
    }
    const saved=add(p,{
      u:unitPrice,q:quantity,o:details.join(', '),
      selection:Object.fromEntries(steps.map(step=>[step.key,step.multiple?[...selection[step.key]]:selection[step.key]])),
      mode:dispatchMode??null,
      address:editingLine?.address!==undefined?editingLine.address:ad
    })
    if(!saved){
      setError('No se pudo guardar la configuración. El producto puede haber sido quitado del carrito; vuelve al carrito e inténtalo otra vez.')
      return false
    }
    setAdded(true)
    return true
  }
  voiceHandlerRef.current=command=>{
    const s=norm(command),success=message=>({message}),error=message=>({message,error:true})
    const missing=steps.find(step=>step.required&&!countFor(step))
    const goToMissing=step=>{
      const target=steps.indexOf(step)
      setReview(false);setViewer(false);setActiveStep(target)
      setError(`Elige una opción obligatoria en ${step.title.toLowerCase()} para continuar.`)
      focusChoice()
    }

    if(/^(siguiente|paso siguiente|continuar|avanzar)/.test(s)){
      const result=continueProductStep(activeStep,steps.length,current.required,countFor(current))
      if(result.type==='invalid'){
        setError(`Selecciona una opción obligatoria en ${current.title.toLowerCase()}.`)
        focusChoice()
        return error(`Primero elige una opción para ${current.title.toLowerCase()}. Di “opciones de ${current.title.toLowerCase()}” para escucharlas.`)
      }
      if(result.type==='review'){
        setReview(true);setError('');focusPanel()
        return success('Llegaste al resumen final. Revisa tus selecciones y di “confirmar agregar al carrito” para continuar.')
      }
      setActiveStep(result.nextStep);setError('');focusPanel()
      return success(`Paso ${result.nextStep+1}: ${steps[result.nextStep].title}. Di “opciones de ${steps[result.nextStep].title.toLowerCase()}” para escuchar las opciones.`)
    }

    if(/^(anterior|paso anterior|volver un paso)/.test(s)){
      if(review){setReview(false);setAdded(false);focusPanel();return success('Volviste a editar tu combo.')}
      if(viewer){stopCamera();setViewer(false);focusPanel();return success('Volviste a la personalización del producto.')}
      if(activeStep===0)return error('Ya estás en el primer paso: hamburguesa.')
      setActiveStep(activeStep-1);setError('');focusPanel()
      return success(`Paso ${activeStep}: ${steps[activeStep-1].title}.`)
    }

    if(/resumen|revisar|finalizar|terminar/.test(s)&&!/agregar/.test(s)){
      if(!canOpenProductReview(activeStep,steps.length)){
        return error(`Avancemos en orden. Completa o confirma el Paso ${activeStep+1}: ${current.title}. Después di “siguiente paso”.`)
      }
      if(missing){goToMissing(missing);return error(`Antes del resumen, elige una opción obligatoria en ${missing.title.toLowerCase()}.`)}
      setReview(true);setError('');focusPanel()
      return success(`Resumen listo. ${steps.map(step=>`${step.title}: ${summaryFor(step)}`).join('. ')}. Total por unidad: ${money(unitPrice)}. Di “confirmar agregar al carrito” para agregarlo.`)
    }

    if(/(agregar|anadir|confirmar).*(carrito|pedido)|carrito/.test(s)){
      if(missing){goToMissing(missing);return error(`Para agregarlo, primero elige una opción obligatoria en ${missing.title.toLowerCase()}.`)}
      if(!review){
        if(!canOpenProductReview(activeStep,steps.length)){
          return error(`Para confirmar, completa primero los pasos en orden. Continúa con el Paso ${activeStep+1}: ${current.title}.`)
        }
        setReview(true);setError('');focusPanel()
        return success(`Tu combo está listo. El total por ${quantity===1?'unidad':'las '+quantity+' unidades'} es ${money(unitPrice*quantity)}. Revisa el resumen y di “confirmar agregar al carrito”.`)
      }
      if(added)return success('Este producto ya está en el carrito.')
      return addProduct()
        ?success(`${p.n} agregado al carrito por ${money(unitPrice*quantity)}.`)
        :error('No se pudo agregar el producto. Revisa las opciones obligatorias.')
    }

    const askingOptions=/opciones|repite|que puedo elegir|lista/.test(s)
    const targetStep=voiceStepFor(steps,command,activeStep)||(askingOptions?current:null)
    if(askingOptions&&targetStep){
      const options=targetStep.options.map(option=>`${option.label}, ${option.price?`adicional ${money(option.price)}`:'incluido'}`).join('; ')
      return success(`Opciones de ${targetStep.title}: ${options}.`)
    }
    if(!targetStep)return null

    const option=voiceOptionFor(targetStep,command)
    if(!option){
      if(/hamburguesa|burger|papa|papas|bebida|gaseosa|salsa|mayonesa|ketchup|aji|tartara|extra|queso|tocino|huevo/.test(s)){
        return error(`No identifiqué esa opción de ${targetStep.title.toLowerCase()}. Di “opciones de ${targetStep.title.toLowerCase()}” para escucharlas.`)
      }
      return null
    }

    const targetIndex=steps.indexOf(targetStep)
    if(!canNavigateToStep(activeStep,targetIndex)){
      return error(`Completemos primero el Paso ${activeStep+1}: ${current.title}. Di “siguiente paso” cuando estés listo.`)
    }
    const missingEarlier=steps.slice(0,targetIndex).find(step=>step.required&&!countFor(step))
    if(missingEarlier){
      goToMissing(missingEarlier)
      return error(`Completemos primero ${missingEarlier.title.toLowerCase()}. Di “opciones de ${missingEarlier.title.toLowerCase()}” para escucharlas.`)
    }

    const selected=selectedFor(targetStep)
    const remove=/quitar|retirar|sin /.test(s)
    if(targetStep.multiple&&remove){
      if(!selected.includes(option.id))return success(`${option.label} no estaba seleccionado.`)
      choose(targetStep,option,true);setActiveStep(targetIndex);setReview(false);focusPanel()
      return success(`${option.label} quitado. Puedes elegir hasta ${targetStep.max} opciones en ${targetStep.title.toLowerCase()}.`)
    }
    if(targetStep.multiple&&selected.includes(option.id))return success(`${option.label} ya está seleccionado.`)
    if(targetStep.multiple&&selected.length>=targetStep.max){
      const message=`Puedes elegir hasta ${targetStep.max} opciones en ${targetStep.title.toLowerCase()}.`
      setError(message);setActiveStep(targetIndex);focusPanel()
      return error(message)
    }

    choose(targetStep,option,true);setReview(false);setViewer(false);setError('')
    const nextStep=targetStep.multiple?null:steps[targetIndex+1]
    if(nextStep){setActiveStep(targetIndex+1);focusPanel()}
    else{setActiveStep(targetIndex);focusPanel()}
    const price=option.price?`con un adicional de ${money(option.price)}`:'incluida'
    const nextHint=nextStep
      ?` Ahora puedes personalizar ${nextStep.title.toLowerCase()}; di “opciones de ${nextStep.title.toLowerCase()}”.`
      :targetStep.multiple
        ?` Puedes elegir otra opción o decir “revisar resumen”.`
        :` Di “revisar resumen” cuando termines.`
    return success(`${option.label} ${price}. La vista previa y el subtotal se actualizaron.${nextHint}`)
  }
  const back=()=>{stopCamera();backFromProduct()}
  const openViewer=()=>{
    setReview(false);setViewer(true)
    focusPanel()
  }
  const closeViewer=()=>{
    stopCamera();setViewer(false);focusPanel()
  }
  const handleKeyDown=event=>{
    if(event.key==='Escape'&&viewer){event.preventDefault();closeViewer()}
    else if(event.key==='Escape'&&isEditingCartItem){event.preventDefault();back()}
  }

  return <div className="max-w-7xl mx-auto p-4" onKeyDown={handleKeyDown}>
    <nav aria-label="Migas de pan" className="mb-3 flex items-center gap-2 text-sm">
      <button type="button" className="link inline-flex items-center gap-1" onClick={back}><AppIcon name="ChevronLeft" size={16}/>{isEditingCartItem?'Cancelar edición':'Volver'}</button>
      <span aria-hidden="true">›</span><span>Menú</span><span aria-hidden="true">›</span><span aria-current="page">{p.n}</span>
    </nav>
    <ProductHeading p={p}/>
    <div className="combo-builder">
      <aside className="combo-builder__visual" aria-label="Vista previa del combo">
        <div className="combo-preview" role="group" aria-label={`Vista previa actualizada: ${details.join(', ')||p.n}`} data-speech-read={`Vista previa de ${p.n}. ${details.join(', ')||'Aún no has personalizado el combo'}. Precio ${money(unitPrice)} por unidad.`}>
          <ReferenceImage src={previewMain.image} alt={`Vista referencial de ${previewMain.label}`} label={previewMain.label} className="combo-preview__main"/>
          <ReferenceImage src={previewFries?.image||'/products/fries.jpg'} alt={`Vista referencial de ${previewFries?.label||'papas regulares'}`} label={previewFries?.label||'Papas'} className="combo-preview__side"/>
          <ReferenceImage src={previewDrink?.image||'/products/drink-regular.jpg'} alt={previewDrink?.imageAlt||`Fotografía referencial de ${previewDrink?.label||'una bebida'}`} label={previewDrink?.label||'Bebida'} className="combo-preview__side"/>
          {selectedOptions.filter(option=>SAUCES.some(sauce=>sauce.id===option.id)||EXTRAS.some(extra=>extra.id===option.id)).length>0&&
            <div className="combo-preview__extras" aria-label="Salsas y extras seleccionados">
              {selectedOptions.filter(option=>SAUCES.some(sauce=>sauce.id===option.id)||EXTRAS.some(extra=>extra.id===option.id)).map(option=><ReferenceImage key={option.id} src={option.image} alt={`Seleccionado: ${option.label}`} label={option.label}/>)}
            </div>}
        </div>
        <div className="rounded-xl border border-line bg-card p-3">
          <p className="font-extrabold">{p.n}</p>
          <p className="text-sm text-muted">{p.d}</p>
          <p className="mt-2 text-2xl font-black text-brand" aria-live="polite" data-speech-read={`Precio actual ${money(unitPrice)} por unidad.`}>{money(unitPrice)} <span className="text-sm font-bold text-muted">por unidad</span></p>
          <button type="button" className="ghost mt-3 inline-flex items-center gap-2" onClick={openViewer}><AppIcon name="Ruler" size={17}/>Ver tamaño real en AR / Comparar escala</button>
        </div>
        <section className="combo-summary" aria-labelledby="combo-summary-title">
          <h2 id="combo-summary-title" className="font-extrabold">Tu combo hasta ahora</h2>
          <ul className="combo-summary__list">
            {steps.map((step,index)=>{
              const label=step.key==='drink'?'Bebida':step.title
              const value=summaryFor(step)
              return <li key={step.key}>
                <button type="button" className="combo-summary__item" disabled={index>activeStep} aria-label={`${label}: ${value}. ${index>activeStep?'Completa primero los pasos anteriores.':'Editar este paso.'}`} onClick={()=>goToStep(index)} data-speech-read={`${label}: ${value}. ${index>activeStep?'Completa primero los pasos anteriores.':'Ir a editar '+step.title+'.'}`}>
                  <span className="combo-summary__category">{label}</span>
                  <span className="combo-summary__value">{value}</span>
                  <AppIcon name="ChevronRight" size={15}/>
                </button>
              </li>
            })}
          </ul>
          <p className="combo-summary__subtotal" aria-live="polite" data-speech-read={`Subtotal actualizado: ${money(unitPrice)} por unidad.`}>
            <span>Subtotal del combo</span><strong>{money(unitPrice)} <span className="text-xs font-semibold text-muted">por unidad</span></strong>
          </p>
        </section>
      </aside>

      <div className="min-w-0">
        {!viewer?<>
          <nav className="stepper" aria-label="Pasos para personalizar el producto">
            {steps.map((step,index)=>{
              const count=countFor(step),summary=selectedFor(step).map(id=>optionFor(step,id)?.label).filter(Boolean).join(', ')
              const complete=review||index<activeStep
              const active=!review&&index===activeStep
              const status=active?'Paso actual':complete?'Completado':'Pendiente'
              return <div key={step.key} className={'stepper__item '+(complete?'is-complete ':'')+(active?'is-active':'')}>
                <button type="button" className="stepper__button" disabled={index>activeStep} aria-current={active?'step':undefined} aria-label={`Paso ${index+1}: ${step.title}. ${step.required?'Obligatorio':'Opcional'}. ${status}.${index>activeStep?' Completa los pasos anteriores para continuar.':''}`} onClick={()=>goToStep(index)} data-speech-read={`Paso ${index+1}: ${step.title}. ${step.required?'Obligatorio':'Opcional'}. ${status}. Selección ${count} de ${step.max}.${summary?' Seleccionado: '+summary:''}`}>
                  <span className="stepper__node">{complete?<AppIcon name="Check" size={15}/>:index+1}</span>
                  <span className="stepper__title">{step.title}</span>
                </button>
                {index<steps.length-1&&<span className={'stepper__connector '+(complete?'is-complete':'')} aria-hidden="true"/>}
              </div>
            })}
          </nav>
          <p className="border-b border-line py-2 text-sm text-muted" role="status" aria-live="polite" data-speech-read={`Paso ${activeStep+1} de ${steps.length}. ${current.title}. ${current.required?'Obligatorio':'Opcional'}. Precio actual ${money(unitPrice)} por unidad.`}>Paso {activeStep+1} de {steps.length}</p>

          {!review?<section ref={panelRef} tabIndex={-1} aria-labelledby="product-step-title" className="outline-none py-3">
            <div className="product-step__heading">
              <div>
                <h2 id="product-step-title" className="text-xl font-extrabold">{activeStep+1}. {current.title}</h2>
                <p className="product-step__instruction"><span className={current.required?'required-badge':'product-step__optional'}>{current.required?'Obligatorio':'Opcional'}</span>{current.required?'Elige una opción para continuar.':'Puedes elegir hasta '+current.max+' opciones o continuar sin agregar.'}</p>
              </div>
              <p id={`step-count-${current.key}`} className="product-step__count" role="status" aria-live="polite" data-speech-read={`Selección ${countFor(current)} de ${current.max}. ${current.required?'Obligatorio':'Opcional'}.`}>
                Selección {countFor(current)}/{current.max}
              </p>
            </div>
            <fieldset className="mt-3" aria-describedby={`step-help-${current.key} step-count-${current.key}`}>
              <legend className="sr-only">{current.title} · {current.required?'Obligatorio':'Opcional'}</legend>
              <p id={`step-help-${current.key}`} className="sr-only">{current.multiple?`Puedes marcar hasta ${current.max} opciones.`:'Selecciona una opción.'}</p>
              <div className="grid gap-2">
                {current.options.map((option,index)=>{
                  const checked=current.multiple?selection[current.key].includes(option.id):selection[current.key]===option.id
                  const inputType=current.multiple?'checkbox':'radio',inputId=`choice-${p.id}-${current.key}-${option.id}`
                  return <div key={option.id} className={'choice-card '+(checked?'is-selected':'')} data-speech-read={`${option.label}. ${option.price?`Adicional ${money(option.price)}.`:'Incluido.'} ${checked?'Seleccionado.':'No seleccionado.'}`}>
                    <input id={inputId} ref={index===0?element=>{inputRefs.current[current.key]=element}:undefined} type={inputType} name={`choice-${p.id}-${current.key}`} value={option.id} checked={checked} required={!current.multiple&&current.required&&index===0} aria-describedby={index===0?`step-help-${current.key} step-count-${current.key}`:undefined} onChange={event=>choose(current,option,event.target.checked)}/>
                    <label htmlFor={inputId} className="choice-card__option">
                      <ReferenceImage src={option.image} alt={option.imageAlt||`Fotografía referencial de ${option.label}`} label={option.label}/>
                      <span className="min-w-0"><span className="block font-bold">{option.label}</span><span className="text-sm text-muted">{option.price?`+${money(option.price)}`:'Incluido'}</span></span>
                    </label>
                    <span className="choice-card__state">
                      {checked?<><AppIcon name="CircleCheck" size={18}/><span>Seleccionado</span></>:'Seleccionar'}
                    </span>
                  </div>
                })}
              </div>
            </fieldset>
            {error&&<p className="err mt-2" role="alert" aria-live="assertive">{error}</p>}
            <div className="mt-4 flex flex-wrap justify-between gap-2">
              <button type="button" className="ghost inline-flex items-center gap-1" onClick={previousStep} disabled={activeStep===0}><AppIcon name="ChevronLeft" size={16}/>Anterior</button>
              <button type="button" className="btn btn-sun inline-flex items-center gap-1" onClick={continueStep}>{activeStep===steps.length-1?'Revisar resumen':'Siguiente paso'}<AppIcon name="ChevronRight" size={16}/></button>
            </div>
          </section>:<section ref={panelRef} tabIndex={-1} aria-labelledby="product-review-title" className="outline-none py-3">
            <h2 id="product-review-title" className="text-xl font-extrabold">Confirma tu personalización antes de agregar</h2>
            <p className="text-sm text-muted">Revisa las cinco etapas completadas y el precio. Usa el stepper o los botones «Editar» para cambiar una selección.</p>
            {isEditingCartItem&&<p className="text-sm font-bold text-brand mt-2">Estás editando un artículo existente; al guardar se actualizará en el carrito.</p>}
            {dispatchMode&&<p className="text-sm text-muted mt-1">Modalidad guardada: {dispatchMode==='delivery'?'Delivery':'Retiro en tienda'}</p>}
            <ul className="review-list mt-3" aria-label="Resumen de personalización">
              {steps.map(step=>{
                const value=selectedFor(step).map(id=>optionFor(step,id)?.label).filter(Boolean).join(', ')||'Sin selección'
                return <li key={step.key}><span><b>{step.title}</b><br/><span className="text-sm text-muted">{value}</span></span><button type="button" className="link text-brand" onClick={()=>goToStep(steps.indexOf(step))}>Editar</button></li>
              })}
            </ul>
            <div className="my-3 flex items-center gap-3">
              <span className="font-bold">Cantidad</span>
              <button type="button" className="w-9 h-9 rounded-lg border-2 border-line bg-card" aria-label="Restar cantidad" onClick={()=>{setQuantity(value=>Math.max(1,value-1));setAdded(false)}}><AppIcon name="Minus" size={16}/></button>
              <b aria-live="polite">{quantity}</b>
              <button type="button" className="w-9 h-9 rounded-lg border-2 border-line bg-card" aria-label="Sumar cantidad" onClick={()=>{setQuantity(value=>value+1);setAdded(false)}}><AppIcon name="Plus" size={16}/></button>
            </div>
            <p className="font-extrabold">Total: {money(unitPrice*quantity)}</p>
            {error&&<p className="err mt-2" role="alert" aria-live="assertive">{error}</p>}
            <div className="mt-4 flex flex-wrap justify-between gap-2">
              <button type="button" className="ghost" onClick={()=>{setReview(false);setAdded(false);focusPanel()}}>Volver a editar pasos</button>
              <button type="button" className="btn btn-sun" onClick={addProduct} disabled={added}>{added?(isEditingCartItem?'Cambios guardados':'Agregado al carrito'):(isEditingCartItem?'Guardar cambios · ':'Agregar ')+money(unitPrice*quantity)}</button>
            </div>
            {added&&<div className="mt-3 flex flex-wrap items-center justify-between gap-2" role="status" aria-live="polite">
              <p className="okm">Producto agregado al carrito.</p>
              <button type="button" className="ghost" onClick={()=>setM({t:'cart'})}>Ver carrito</button>
              <button type="button" className="link text-brand" onClick={back}>Seguir comprando</button>
            </div>}
          </section>}
        </>:<section ref={panelRef} tabIndex={-1} aria-labelledby="scale-title" className="outline-none py-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><h2 id="scale-title" className="text-xl font-extrabold">Tamaño real y comparación de escala</h2><p className="text-sm text-muted">Medidas referenciales; el tamaño puede variar según la preparación.</p></div>
            <button type="button" className="ghost inline-flex items-center gap-1" onClick={closeViewer}><AppIcon name="ChevronLeft" size={16}/>Volver al producto</button>
          </div>
          <figure className="scale-stage mt-3">
            <video ref={videoRef} className={cameraStatus==='active'?'scale-camera':'scale-camera scale-camera--hidden'} autoPlay playsInline muted aria-hidden="true"/>
            {cameraStatus!=='active'&&<img className="scale-photo" src="/products/scale-meal.jpg" alt="Hamburguesas y papas servidas sobre una mesa clara, fotografía referencial de una comida."/>}
            <figcaption className="scale-stage__caption">{cameraStatus==='active'?'Cámara activa: la imagen es en vivo y no calcula la escala física.':'Escena fotográfica de comida servida sobre una mesa; las medidas se muestran por separado.'}</figcaption>
          </figure>
          <div className="scale-measurements" role="group" aria-label="Medidas referenciales de las selecciones">
            <article className="scale-measurement" data-speech-read={`${previewBurger?.label||'Hamburguesa Regular'}. Diámetro aproximado: ${burgerCm} centímetros. Peso en gramos no publicado en la ficha.`}>
              <ReferenceImage src={previewMain.image} alt={`Fotografía referencial de ${previewBurger?.label||p.n}`} label={previewBurger?.label||p.n} className="scale-measurement__photo"/>
              <div><h3 className="font-extrabold">{previewBurger?.label||'Hamburguesa Regular'}</h3><p>Diámetro aprox. <b>Ø {burgerCm} cm</b></p><p className="text-sm text-muted">Peso (g): no informado en la ficha.</p></div>
            </article>
            <article className="scale-measurement" data-speech-read={`${previewFries?.label||'Papa Regular'}. Largo aproximado: ${friesCm} centímetros. Peso en gramos no publicado en la ficha.`}>
              <ReferenceImage src={previewFries?.image||'/products/fries.jpg'} alt={`Fotografía referencial de ${previewFries?.label||'papas regulares'}`} label={previewFries?.label||'Papas'} className="scale-measurement__photo"/>
              <div><h3 className="font-extrabold">{previewFries?.label||'Papa Regular'}</h3><p>Largo aprox. <b>{friesCm} cm</b></p><p className="text-sm text-muted">Peso (g): no informado en la ficha.</p></div>
            </article>
          </div>
          <p className="mt-2 text-sm" role="status" aria-live="polite">
            {cameraStatus==='active'?'Cámara activa. La vista en vivo es referencial; compara los tamaños con las medidas indicadas.':
              cameraStatus==='loading'?'Solicitando acceso a la cámara…':
              'Vista fotográfica lista. Las medidas son aproximadas y el peso oficial no está disponible.'}
          </p>
          {cameraError&&<p className="err mt-1" role="alert">{cameraError}</p>}
          <div className="scale-controls mt-3">
            <fieldset><legend className="font-bold">Tamaño de hamburguesa</legend><div className="flex flex-wrap gap-2 mt-1">{steps[0].options.map(option=><button type="button" key={option.id} className="chip" aria-pressed={selection.burger===option.id} onClick={()=>{setSelection(value=>({...value,burger:option.id}));setAdded(false)}}>{option.id==='medium'?'Mediana':option.id==='large'?'Grande':'Regular'}</button>)}</div></fieldset>
            <fieldset><legend className="font-bold">Tamaño de papas</legend><div className="flex flex-wrap gap-2 mt-1">{FRIES.map(option=><button type="button" key={option.id} className="chip" aria-pressed={selection.fries===option.id} onClick={()=>{setSelection(value=>({...value,fries:option.id}));setAdded(false)}}>{option.id==='medium'?'Mediana':option.id==='large'?'Grande':'Regular'}</button>)}</div></fieldset>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {cameraStatus==='active'
              ?<button type="button" className="ghost inline-flex items-center gap-2" onClick={stopCamera}><AppIcon name="Camera" size={17}/>Detener cámara</button>
              :<button type="button" className="btn inline-flex items-center gap-2" onClick={requestCamera} disabled={cameraStatus==='loading'}><AppIcon name="Camera" size={17}/>{cameraStatus==='loading'?'Solicitando permiso…':'Activar cámara / AR referencial'}</button>}
            <button type="button" className="ghost" onClick={()=>{stopCamera();setCameraStatus('2d');setCameraError('')}}>Usar solo vista 2D</button>
          </div>
          <p className="mt-2 text-xs text-muted">La cámara se activa solo si la solicitas. La imagen se muestra en este dispositivo y no se captura ni se guarda.</p>
        </section>}
      </div>
    </div>
  </div>
}

function simpleOptions(p){
  if(p.id==='x1')return FRIES
  if(p.id==='x2')return DRINKS
  if(p.c==='hamb'){
    const name=p.n.replace(/^Hamburguesa\s+/i,'')
    return [
      {id:'regular',label:`${name} Regular`,price:0,image:BURGER_IMAGES[0]},
      {id:'medium',label:`${name} Mediana`,price:3,image:BURGER_IMAGES[1]},
      {id:'large',label:`${name} Grande`,price:6,image:BURGER_IMAGES[2]}
    ]
  }
  if(p.c==='pollo')return [
    {id:'regular',label:'Porción Regular',price:0,image:p.image},
    {id:'large',label:'Porción Grande',price:4,image:p.image}
  ]
  return [
    {id:'regular',label:'Tamaño Regular',price:0,image:p.image},
    {id:'medium',label:'Tamaño Mediano',price:3,image:p.image},
    {id:'large',label:'Tamaño Grande',price:6,image:p.image}
  ]
}

function restoreSimpleOption(options,line){
  if(!line)return ''
  const saved=line.selection?.simple
  if(options.some(option=>option.id===saved))return saved
  return options.find(option=>norm(line.o||'').includes(norm(option.label)))?.id||''
}

function SimpleProductPage({p}){
  const{add,backFromProduct,cartEditItem,isEditingCartItem,ad}=useStore()
  const{registerProductVoiceHandler}=useVoice()
  const options=simpleOptions(p)
  const voiceStep={key:p.id==='x1'?'fries':p.id==='x2'?'drink':p.c==='hamb'?'burger':'simple',options}
  const editingLine=cartEditItem?.id===p.id?cartEditItem:null
  const[selected,setSelected]=useState(()=>restoreSimpleOption(options,editingLine)),[quantity,setQuantity]=useState(editingLine?.q||1),[error,setError]=useState(''),[added,setAdded]=useState(false)
  const firstOption=useRef(null),voiceHandlerRef=useRef(null)
  const active=options.find(option=>option.id===selected)
  const total=p.p+(active?.price||0)
  const dispatchMode=editingLine?.mode!==undefined?editingLine.mode:ad?.type
  useEffect(()=>{
    setSelected(restoreSimpleOption(options,editingLine));setQuantity(editingLine?.q||1);setError('');setAdded(false)
  },[p.id,editingLine?.k])
  const addProduct=()=>{
    if(!active){setError('Selecciona una opción obligatoria antes de agregar.');firstOption.current?.focus();return false}
    const saved=add(p,{
      u:total,q:quantity,o:active.label,selection:{simple:active.id},
      mode:dispatchMode??null,
      address:editingLine?.address!==undefined?editingLine.address:ad
    })
    if(!saved){setError('No se pudo guardar la configuración. El producto puede haber sido quitado del carrito; vuelve al carrito e inténtalo otra vez.');return false}
    setAdded(true);setError('')
    return true
  }
  useEffect(()=>registerProductVoiceHandler(command=>voiceHandlerRef.current?.(command)),[registerProductVoiceHandler])
  voiceHandlerRef.current=command=>{
    const s=norm(command),success=message=>({message}),error=message=>({message,error:true})
    if(/opciones|repite|que puedo elegir|lista/.test(s)){
      return success(`Opciones de ${p.n}: ${options.map(option=>`${option.label}, ${option.price?`adicional ${money(option.price)}`:'incluido'}`).join('; ')}.`)
    }
    if(/(agregar|anadir|confirmar).*(carrito|pedido)|carrito/.test(s)){
      if(added)return success('Este producto ya está en el carrito.')
      return addProduct()
        ?success(`${p.n} ${isEditingCartItem?'actualizado en':'agregado al'} carrito por ${money(total*quantity)}.`)
        :error('Selecciona una opción obligatoria antes de agregar. Di “opciones” para escucharlas.')
    }
    const option=voiceOptionFor(voiceStep,command)
    if(!option)return null
    setSelected(option.id);setError('');setAdded(false)
    return success(`${option.label} seleccionada ${option.price?`con un adicional de ${money(option.price)}`:'incluida'}. La vista previa y el precio se actualizaron. Di “agregar al carrito” para continuar.`)
  }
  return <div className="max-w-7xl mx-auto p-4" onKeyDown={event=>{if(event.key==='Escape'&&isEditingCartItem){event.preventDefault();backFromProduct()}}}>
    <nav aria-label="Migas de pan" className="mb-3 flex items-center gap-2 text-sm">
      <button type="button" className="link inline-flex items-center gap-1" onClick={backFromProduct}><AppIcon name="ChevronLeft" size={16}/>{isEditingCartItem?'Cancelar edición':'Volver'}</button>
      <span aria-hidden="true">›</span><span>Menú</span><span aria-hidden="true">›</span><span aria-current="page">{p.n}</span>
    </nav>
    <ProductHeading p={p}/>
    <div className="simple-product">
      <section aria-label={`Imagen referencial de ${p.n}`} className="rounded-2xl border border-line bg-card p-3">
        <ReferenceImage src={active?.image||p.image} alt={`Imagen referencial de ${active?.label||p.n}`} label={active?.label||p.n} className="simple-product__image"/>
        <h2 className="mt-3 text-xl font-extrabold">{p.n}</h2>
        <p className="text-sm text-muted">{p.d}</p>
        <p className="mt-2 text-2xl font-black text-brand" aria-live="polite">{money(total)}</p>
      </section>
      <section aria-labelledby="simple-options-title" className="rounded-2xl border border-line bg-card p-4">
        <h2 id="simple-options-title" className="text-xl font-extrabold">Elige una opción <span className="required-badge">Obligatorio</span></h2>
        <p className="text-sm text-muted mt-1">Cada opción incluye una imagen referencial y su precio adicional.</p>
        <fieldset className="mt-3" aria-describedby="simple-choice-status">
          <legend className="sr-only">Opciones de {p.n}</legend>
          <div className="grid gap-2">
            {options.map((option,index)=><label key={option.id} className={'choice-option '+(selected===option.id?'is-selected':'')}>
              <input ref={index===0?firstOption:null} type="radio" name={`simple-${p.id}`} required checked={selected===option.id} onChange={()=>{setSelected(option.id);setError('');setAdded(false)}}/>
              <ReferenceImage src={option.image} alt={option.imageAlt||`Fotografía referencial de ${option.label}`} label={option.label} className="simple-product__option-image"/>
              <span className="flex-1"><span className="block font-bold">{option.label}</span><span className="text-sm text-muted">{option.price?`+${money(option.price)}`:'Incluido'}</span></span>
              {selected===option.id?<span className="inline-flex items-center gap-1 font-bold"><AppIcon name="CircleCheck" size={17}/>Seleccionado</span>:<span>Seleccionar</span>}
            </label>)}
          </div>
          <p id="simple-choice-status" className="mt-2 text-sm" role={error?'alert':'status'} aria-live={error?'assertive':'polite'}>
            {error|| (active?`Opción seleccionada: ${active.label}.`:'Selecciona 1 opción obligatoria.')}
          </p>
        </fieldset>
        <div className="my-4 flex items-center gap-3">
          <span className="font-bold">Cantidad</span>
          <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border-2 border-line bg-surface" aria-label="Restar cantidad" onClick={()=>{setQuantity(value=>Math.max(1,value-1));setAdded(false)}}><AppIcon name="Minus" size={16}/></button>
          <b aria-live="polite">{quantity}</b>
          <button type="button" className="grid h-9 w-9 place-items-center rounded-lg border-2 border-line bg-surface" aria-label="Sumar cantidad" onClick={()=>{setQuantity(value=>value+1);setAdded(false)}}><AppIcon name="Plus" size={16}/></button>
        </div>
        {dispatchMode&&<p className="text-sm text-muted">Modalidad guardada: {dispatchMode==='delivery'?'Delivery':'Retiro en tienda'}</p>}
        <button type="button" className="btn btn-sun mt-4 w-full" onClick={addProduct} disabled={added}>{added?(isEditingCartItem?'Cambios guardados':'Agregado al carrito'):(isEditingCartItem?'Guardar cambios · ':'Agregar al carrito · ')+money(total*quantity)}</button>
        {added&&<div className="mt-3 flex flex-wrap items-center justify-between gap-2" role="status" aria-live="polite">
          <p className="okm">Producto agregado al carrito.</p>
          <button type="button" className="ghost" onClick={backFromProduct}>Seguir comprando</button>
        </div>}
        {isEditingCartItem&&<button type="button" className="ghost mt-3 w-full" onClick={backFromProduct}>Cancelar edición</button>}
      </section>
    </div>
  </div>
}

export default function ProductBuilderPage(){
  const{product,go,cartEditItem}=useStore()
  if(!product)return <div className="mx-auto max-w-4xl p-4" role="alert"><p>No hay un producto seleccionado.</p><button className="btn mt-2" onClick={()=>go('menu')}>Volver al menú</button></div>
  const builder=['black','epica','combos','promos','menus'].includes(product.c)
  const key=product.id+':'+(cartEditItem?.k||'new')
  return builder?<ProductBuilder key={key} p={product}/>:<SimpleProductPage key={key} p={product}/>
}
