import { useEffect, useRef, useState } from 'react'
import Modal from '../Modal'
import AppIcon from '../AppIcon'

const SIZES=[
  {id:'regular',label:'Regular',factor:1},
  {id:'medium',label:'Mediana',factor:1.25},
  {id:'large',label:'Grande',factor:1.5}
]
const ITEMS=[
  {id:'burger',name:'Hamburguesa',image:'/products/ar-burger-reference.webp',alt:'Hamburguesa referencial sobre fondo neutro',baseWidth:44,baseHeight:39},
  {id:'fries',name:'Papas',image:'/products/ar-fries-reference.webp',alt:'Papas fritas referenciales en su empaque',baseWidth:37,baseHeight:42}
]
const clamp=(value,min,max)=>Math.min(max,Math.max(min,value))
const distance=(first,second)=>Math.hypot(first.x-second.x,first.y-second.y)

function useCamera(videoRef,retry){
  const[status,setStatus]=useState('loading')
  const[message,setMessage]=useState('Solicitando permiso para usar la cámara…')
  const streamRef=useRef(null)

  useEffect(()=>{
    let active=true
    const start=async()=>{
      setStatus('loading')
      setMessage('Solicitando permiso para usar la cámara…')
      if(!navigator.mediaDevices?.getUserMedia){
        setStatus('no-camera')
        setMessage('Este navegador no ofrece acceso a la cámara. Puedes usar el simulador con la imagen de respaldo.')
        return
      }
      try{
        const stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'}},audio:false})
        if(!active){stream.getTracks().forEach(track=>track.stop());return}
        streamRef.current=stream
        if(videoRef.current){
          videoRef.current.srcObject=stream
          await videoRef.current.play().catch(()=>{})
        }
        setStatus('success')
        setMessage('Cámara activa. La vista es referencial; usa el control de escala para comparar tamaños.')
      }catch(error){
        if(!active)return
        if(error?.name==='NotAllowedError'||error?.name==='PermissionDeniedError'){
          setStatus('permission-denied')
          setMessage('No se concedió permiso para la cámara. La simulación continúa con la imagen de respaldo.')
        }else if(error?.name==='NotFoundError'||error?.name==='DevicesNotFoundError'){
          setStatus('no-camera')
          setMessage('No se encontró una cámara disponible. La simulación continúa con la imagen de respaldo.')
        }else{
          setStatus('error')
          setMessage('No fue posible iniciar la cámara. La simulación continúa con la imagen de respaldo.')
        }
      }
    }
    start()
    return()=>{
      active=false
      streamRef.current?.getTracks().forEach(track=>track.stop())
      streamRef.current=null
      if(videoRef.current)videoRef.current.srcObject=null
    }
  },[retry,videoRef])

  return {status,message}
}

export default function ArSimulator({onClose,initialBurger='regular',initialFries='regular'}){
  const[burgerSize,setBurgerSize]=useState(initialBurger)
  const[friesSize,setFriesSize]=useState(initialFries)
  const[scale,setScale]=useState(1)
  const[position,setPosition]=useState({x:0,y:0})
  const[retry,setRetry]=useState(0)
  const videoRef=useRef(null)
  const stageRef=useRef(null)
  const activePointers=useRef(new Map())
  const gesture=useRef({distance:0,scale:1,position:{x:0,y:0},origin:{x:0,y:0}})
  const{status,message}=useCamera(videoRef,retry)
  const activeSizes={burger:burgerSize,fries:friesSize}
  const setSize={burger:setBurgerSize,fries:setFriesSize}
  const currentFactor={
    burger:SIZES.find(size=>size.id===burgerSize)?.factor||1,
    fries:SIZES.find(size=>size.id===friesSize)?.factor||1
  }

  const pointFromEvent=event=>{
    const bounds=stageRef.current?.getBoundingClientRect()
    return bounds?{x:event.clientX-bounds.left,y:event.clientY-bounds.top}:{x:0,y:0}
  }
  const onPointerDown=event=>{
    if(!stageRef.current)return
    event.currentTarget.setPointerCapture(event.pointerId)
    activePointers.current.set(event.pointerId,pointFromEvent(event))
    const pointers=[...activePointers.current.values()]
    gesture.current={...gesture.current,position,distance:pointers.length>1?distance(pointers[0],pointers[1]):0,scale}
    if(pointers.length===1)gesture.current.origin=pointers[0]
  }
  const onPointerMove=event=>{
    if(!activePointers.current.has(event.pointerId))return
    activePointers.current.set(event.pointerId,pointFromEvent(event))
    const pointers=[...activePointers.current.values()]
    if(pointers.length>1){
      const currentDistance=distance(pointers[0],pointers[1])
      if(gesture.current.distance>0)setScale(clamp(gesture.current.scale*currentDistance/gesture.current.distance,.7,1.8))
      return
    }
    const start=gesture.current.origin,current=pointFromEvent(event)
    setPosition({x:gesture.current.position.x+current.x-start.x,y:gesture.current.position.y+current.y-start.y})
  }
  const onPointerUp=event=>{
    activePointers.current.delete(event.pointerId)
    if(activePointers.current.size===1){
      const [pointer]=[...activePointers.current.values()]
      gesture.current={...gesture.current,origin:pointer,position}
    }
  }
  const changePosition=(dx,dy)=>setPosition(current=>({x:clamp(current.x+dx,-120,120),y:clamp(current.y+dy,-100,100)}))
  const center=()=>setPosition({x:0,y:0})
  const reset=()=>{
    setBurgerSize('regular');setFriesSize('regular');setScale(1);center()
  }

  return <Modal t="Simulador de tamaño AR" x={onClose}>
    <div className="ar-simulator">
      <p className="text-sm text-muted">Mueve los productos en la escena. Elige tamaños y ajusta la escala con gesto o controles accesibles.</p>
      <div className={'ar-stage mt-4 '+(status==='success'?'is-camera-active':'')} ref={stageRef} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} aria-label="Escena interactiva de simulación">
        <video ref={videoRef} className={'ar-stage__camera '+(status==='success'?'is-active':'')} autoPlay playsInline muted aria-hidden="true"/>
        <img className="ar-stage__table" src="/products/scale-meal.jpg" alt="" aria-hidden="true"/>
        <div className="ar-stage__shade" aria-hidden="true"/>
        <div className="ar-stage__objects" style={{'--ar-scale':scale,'--ar-x':`${position.x}px`,'--ar-y':`${position.y}px`}}>
          {ITEMS.map(item=>{
            const factor=currentFactor[item.id]
            return <figure className={`ar-object ar-object--${item.id}`} key={item.id} style={{'--item-factor':factor}}>
              <img src={item.image} alt={item.alt} draggable="false"/>
              <figcaption>{item.name} {SIZES.find(size=>size.id===activeSizes[item.id])?.label}</figcaption>
            </figure>
          })}
        </div>
        <span className="ar-stage__hint">Arrastra o pellizca para mover o escalar</span>
      </div>
      <div className={'ar-camera-status ar-camera-status--'+status} role={status==='error'||status==='permission-denied'?'alert':'status'} aria-live="polite">
        <span>{message}</span>
        <button type="button" className="link shrink-0 text-brand" onClick={()=>setRetry(value=>value+1)} disabled={status==='loading'}>Reintentar cámara</button>
      </div>

      <div className="ar-size-groups">
        {ITEMS.map(item=><fieldset key={item.id}>
          <legend className="font-extrabold">Tamaño de {item.name.toLowerCase()}</legend>
          <div className="ar-size-options" role="radiogroup" aria-label={`Tamaño de ${item.name.toLowerCase()}`}>
            {SIZES.map(size=><button type="button" key={size.id} role="radio" aria-checked={activeSizes[item.id]===size.id} className="chip" onClick={()=>setSize[item.id](size.id)}>
              {size.label} · {size.factor.toFixed(2).replace(/0$/,'')}×
            </button>)}
          </div>
          <p className="mt-1 text-sm text-muted" aria-live="polite">{item.name}: tamaño {SIZES.find(size=>size.id===activeSizes[item.id])?.label}, factor visual {currentFactor[item.id]}×.</p>
        </fieldset>)}
      </div>
      <label htmlFor="ar-scale-slider" className="mt-4 block font-extrabold">Escala general: {scale.toFixed(2)}×</label>
      <input id="ar-scale-slider" className="ar-scale-slider" type="range" min="0.7" max="1.8" step="0.05" value={scale} onChange={event=>setScale(Number(event.target.value))} aria-valuetext={`Escala ${scale.toFixed(2)} veces`}/>
      <div className="ar-controls mt-3" role="group" aria-label="Controles sin gestos">
        <button type="button" className="chip" aria-label="Mover productos a la izquierda" onClick={()=>changePosition(-12,0)}>← Mover izquierda</button>
        <button type="button" className="chip" aria-label="Mover productos a la derecha" onClick={()=>changePosition(12,0)}>Mover derecha →</button>
        <button type="button" className="chip" aria-label="Aumentar escala" onClick={()=>setScale(value=>clamp(value+.1,.7,1.8))}>Aumentar escala +</button>
        <button type="button" className="chip" aria-label="Reducir escala" onClick={()=>setScale(value=>clamp(value-.1,.7,1.8))}>Reducir escala −</button>
        <button type="button" className="ghost inline-flex min-h-11 items-center justify-center gap-1" onClick={center}><AppIcon name="LocateFixed" size={16}/>Centrar</button>
        <button type="button" className="ghost inline-flex min-h-11 items-center justify-center gap-1" onClick={reset}><AppIcon name="RotateCcw" size={16}/>Restablecer</button>
      </div>
      <p className="mt-3 rounded-xl bg-soft p-3 text-xs text-muted">Cámara: {status==='success'?'activa; el video se muestra localmente y no se captura.':status==='loading'?'solicitando permiso.':status==='permission-denied'?'permiso denegado; escena fotográfica de respaldo activa.':status==='no-camera'?'sin cámara; escena fotográfica de respaldo activa.':'error; escena fotográfica de respaldo activa.'} Esta simulación web no sustituye la AR nativa ni mide el producto en centímetros reales.</p>
    </div>
  </Modal>
}
