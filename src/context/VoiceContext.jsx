import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { useStore } from './StoreContext'
import { useA11y, speak, stopSpeaking } from './A11yContext'
import { CATS, COUP, norm, P, money } from '../data/products'
import { LOC, STEPS } from '../data/locales'

const Ctx=createContext()
export const useVoice=()=>useContext(Ctx)

const matchProduct=(text,list=P)=>{
  const words=norm(text).split(/\s+/).filter(word=>word.length>2)
  return list.map(item=>{
    const name=norm(item.n).split(/\s+/).filter(word=>word.length>2)
    return {item,score:name.length?name.filter(word=>words.includes(word)).length/name.length:0}
  }).sort((a,b)=>b.score-a.score)
}

export function VoiceProvider({children}){
  const S=useStore(),A=useA11y()
  const[vst,setVst]=useState('idle'),[fb,setFb]=useState(''),[history,setHistory]=useState([])
  const[handsFree,setHandsFree]=useState(false),[recommendation,setRecommendation]=useState(null)
  const rec=useRef(),runR=useRef(),productVoiceHandler=useRef(null),startRecognitionRef=useRef()
  const handsFreeRef=useRef(false),replyPending=useRef(false),processingUtterance=useRef(false),restartTimer=useRef()
  const registerProductVoiceHandler=useCallback(handler=>{
    productVoiceHandler.current=handler
    return ()=>{if(productVoiceHandler.current===handler)productVoiceHandler.current=null}
  },[])
  const record=(command,response)=>setHistory(h=>[...h.slice(-5),{command,response}])
  const scheduleRestart=()=>{
    clearTimeout(restartTimer.current)
    restartTimer.current=setTimeout(()=>{
      if(handsFreeRef.current&&!replyPending.current&&!startRecognitionRef.current?.(true))disableHandsFree(false)
    },650)
  }
  const resumeHandsFree=()=>{
    if(!handsFreeRef.current)return
    replyPending.current=false
    processingUtterance.current=false
    scheduleRestart()
  }
  const pauseHandsFree=()=>{
    if(!handsFreeRef.current||replyPending.current)return
    replyPending.current=true
    clearTimeout(restartTimer.current)
    if(rec.current){
      try{rec.current.stop()}catch(error){setFb('No se pudo pausar el micrófono: '+error.message)}
    }
  }
  const announce=text=>{
    if(handsFreeRef.current){
      pauseHandsFree()
      const started=speak(text,resumeHandsFree)
      if(!started)resumeHandsFree()
      return started
    }
    return speak(text)
  }
  const stopVoicePlayback=()=>{
    stopSpeaking()
    resumeHandsFree()
  }
  const pauseVoicePlayback=()=>{
    const wasPaused=typeof window!=='undefined'&&window.speechSynthesis?.paused
    const changed=A.pauseSpeaking()
    if(handsFreeRef.current&&changed){
      if(wasPaused)resumeHandsFree()
      else if(window.speechSynthesis?.paused)pauseHandsFree()
    }
    return changed
  }
  const ok=(command,text,announceResult=true)=>{
    setFb('✔ '+text);setVst('done');record(command,text)
    if(announceResult)announce(text)
    return text
  }
  const fail=(command,text)=>{
    setFb(text);setVst('error:command');record(command,text)
    announce(text)
    return text
  }
  const visibleChoices=()=>{
    const controls=[...document.querySelectorAll('#main button:not(:disabled),[role="dialog"] button:not(:disabled)')]
      .filter(node=>node.getClientRects().length&&!node.closest('#voice-assistant'))
      .map(node=>(node.getAttribute('aria-label')||node.innerText||'').trim().replace(/\s+/g,' '))
      .filter(Boolean)
    return [...new Set(controls)].slice(0,12)
  }
  const findCartMatch=phrase=>{
    const matches=matchProduct(phrase,S.cart),match=matches[0]
    return {match,ambiguous:!!match&&matches[1]?.score===match.score}
  }
  const activateVisibleChoice=phrase=>{
    const wanted=norm(phrase).replace(/[.!?]+$/,'').trim()
    const controls=[...document.querySelectorAll('#main button:not(:disabled),[role="dialog"] button:not(:disabled)')]
      .filter(node=>node.getClientRects().length&&!node.closest('#voice-assistant'))
    const matches=controls.filter(node=>norm(node.getAttribute('aria-label')||node.innerText||'').replace(/[.!?]+$/,'').trim()===wanted)
    if(matches.length===1){matches[0].click();return 'activated'}
    if(matches.length>1)return 'ambiguous'
    return 'missing'
  }
  const run=raw=>{
    const command=String(raw||'').trim(),s=norm(command),a=A.a
    setFb('');setVst('processing')
    if(!s)return fail(command,'Escribe una instrucción o elige una acción rápida.')
    if(/restablec/.test(s)){A.reset();return ok(command,'Accesibilidad restablecida')}
    if(/protanop/.test(s)){A.setA({...a,m:'pro'});return ok(command,'Protanopía activada')}
    if(/deuteranop|daltonis/.test(s)){A.setA({...a,m:'deu'});return ok(command,'Modo daltonismo activado')}
    if(/tritanop/.test(s)){A.setA({...a,m:'tri'});return ok(command,'Tritanopía activada')}
    if(/contraste/.test(s)){A.setA({...a,m:'hc'});return ok(command,'Alto contraste activado')}
    if(/aument\w* texto|texto mas grande/.test(s)){const n=[100,125,150,200].find(z=>z>a.fs)||200;A.setA({...a,fs:n});return ok(command,'Texto al '+n+'%')}
    if(/^(?:detener|desactivar|apagar)\s+(?:la\s+)?(?:escucha|asistente)(?:\s+de voz)?(?:\s+manos libres)?$/.test(s)){
      disableHandsFree();return ok(command,'Escucha manos libres desactivada.',false)
    }
    if(/detener lectura|parar lectura/.test(s)){stopVoicePlayback();return ok(command,'Lectura detenida',false)}
    if(/^(lee|leer)\s+(la\s+)?(pagina|contenido|seccion)/.test(s)){
      const dialog=document.querySelector('[role="dialog"][aria-modal="true"]:not(#voice-assistant)')
      const text=(dialog?.innerText||document.getElementById('main')?.innerText||'').trim().slice(0,5000)
      if(!text)return fail(command,'No encontré contenido para leer.')
      if(!announce(text))return fail(command,'La lectura en voz alta no está disponible en este navegador.')
      return ok(command,'Leyendo el contenido actual',false)
    }
    if(/opciones visibles|que puedo elegir|lista de opciones/.test(s)){
      const choices=visibleChoices()
      return choices.length?ok(command,'Puedes elegir: '+choices.join(', ')):fail(command,'No encontré opciones visibles en esta sección.')
    }
    if(S.view==='product'){
      const result=productVoiceHandler.current?.(command)
      if(result)return result.error?fail(command,result.message):ok(command,result.message)
    }
    if(/^(deshacer|recuperar ultimo)/.test(s)&&S.undo){S.restore();return ok(command,'Se restauró '+S.undo.n)}
    if(/^(?:aplicar|aplica|usa|usar|poner)\s+cupon\s+([a-z0-9]+)/.test(s)){
      const code=s.match(/(?:aplicar|aplica|usa|usar|poner)\s+cupon\s+([a-z0-9]+)/)[1].toUpperCase(),coupon=COUP[code]
      if(!coupon)return fail(command,'Cupón inválido. Puedes probar BEMBOSPROMO o BEMBOS10.')
      if(coupon.min&&S.sub<coupon.min)return fail(command,'El cupón requiere una compra mínima de '+money(coupon.min)+'.')
      S.setCoupon(code);return ok(command,'Cupón '+code+' aplicado.')
    }
    if(/^(?:aumentar|aumenta|sumar|agregar una unidad a)\s+/.test(s)){
      const {match:item,ambiguous}=findCartMatch(command.replace(/^(?:aumentar|aumenta|sumar|agregar una unidad a)\s+/i,''))
      if(ambiguous)return fail(command,'Hay varias configuraciones de ese producto en el carrito. Di el nombre y sus opciones.')
      if(item?.score>=.5){S.qty(item.item.k,1);return ok(command,'Una unidad más de '+item.item.n)}
    }
    if(/^(?:disminuir|disminuye|restar|quitar una unidad (?:a|de))\s+/.test(s)){
      const {match:item,ambiguous}=findCartMatch(command.replace(/^(?:disminuir|disminuye|restar|quitar una unidad (?:a|de))\s+/i,''))
      if(ambiguous)return fail(command,'Hay varias configuraciones de ese producto en el carrito. Di el nombre y sus opciones.')
      if(item?.score>=.5){S.qty(item.item.k,-1);return ok(command,'Una unidad menos de '+item.item.n)}
    }
    if(/^(?:eliminar|elimina|quita|quitar del carrito)\s+/.test(s)){
      const {match:item,ambiguous}=findCartMatch(command.replace(/^(?:eliminar|elimina|quita|quitar del carrito)\s+/i,''))
      if(ambiguous)return fail(command,'Hay varias configuraciones de ese producto en el carrito. Di el nombre y sus opciones.')
      if(item?.score>=.5){S.rm(item.item.k);return ok(command,'Eliminado '+item.item.n+'. Di deshacer para recuperarlo.')}
    }
    if(/resumen (?:del )?carrito|total del carrito/.test(s)){
      return ok(command,`${S.cart.length} productos. Subtotal ${money(S.sub)}, descuento ${money(S.disc)}, envío ${S.ship?money(S.ship):'gratis'} y total ${money(S.total)}.`)
    }
    if(/estado (?:de )?(?:mi )?pedido/.test(s)&&S.orders.length){
      const order=S.orders[0]
      return ok(command,`Pedido ${order.code}: ${STEPS[order.s]?.[1]||'estado desconocido'}. Total ${money(order.total)}.`)
    }
    if(/^(?:buscar|busca|ver)\s+locales?\s+(?:con\s+)?delivery$/.test(s)){
      S.setVoiceLocaleQuery('');S.setVoiceLocaleDispatch('delivery');S.go('locales')
      return ok(command,'Mostrando locales con delivery.')
    }
    if(/^(?:buscar|busca|ver)\s+locales?\s+(?:con\s+)?retiro$/.test(s)){
      S.setVoiceLocaleQuery('');S.setVoiceLocaleDispatch('retiro');S.go('locales')
      return ok(command,'Mostrando locales con retiro en tienda.')
    }
    const localSearch=s.match(/^(?:buscar|busca|encuentra|ver)\s+(?:el\s+)?local(?:es)?\s+(?:(?:en|de)\s+)?(.+)/)
    if(localSearch){
      const query=localSearch[1]
      S.setVoiceLocaleQuery(query);S.go('locales');return ok(command,'Buscando locales en '+query)
    }
    const localSelection=s.match(/^(?:selecciona|elige)\s+(?:el\s+)?local\s+(.+)/)
    if(localSelection){
      const localName=localSelection[1].replace(/\s+(?:para\s+)?(?:delivery|retiro)$/,'')
      const local=LOC.find(item=>norm(item[1])===localName||norm(item[3]).includes(localName))
      if(!local)return fail(command,'No encontré ese local. Di “buscar local” seguido del nombre o distrito.')
      const delivery=/delivery/.test(s)
      if(delivery&&(local[4]&1)!==1)return fail(command,local[1]+' no ofrece delivery. Puedes elegir retiro en tienda.')
      S.setAd({type:delivery?'delivery':'retiro',text:local[1],local:local[1]})
      return ok(command,'Local '+local[1]+' seleccionado para '+(delivery?'delivery':'retiro en tienda')+'.')
    }
    const address=command.match(/^(?:mi\s+)?direcci[oó]n(?:\s+es)?\s+(.+)/i)
    if(address){
      const spokenAddress=address[1].trim()
      if(spokenAddress.length<8||!/\d/.test(spokenAddress))return fail(command,'Para guardar delivery, di una dirección con calle y número o escríbela en el formulario.')
      S.setAd({type:'delivery',text:spokenAddress})
      return ok(command,'Dirección de delivery guardada: '+spokenAddress)
    }
    if(/delivery|direccion|direcci[oó]n|retiro en tienda|recoger en tienda/.test(s)){
      const type=/retiro|recoger/.test(s)?'retiro':'delivery'
      S.setM({t:'addr',type})
      return ok(command,type==='delivery'?'Abriendo dirección de delivery. Puedes dictarla o escribirla.':'Abriendo selección de retiro en tienda.')
    }
    if(/recomi/.test(s)){
      setRecommendation({p:/\b(2|dos)\b/.test(s)?'2':undefined})
      return ok(command,'Recomendador listo. Elige personas y presupuesto.')
    }
    if(/promociones para 2|promos para 2|promociones para dos|promos para dos/.test(s)){S.setVf('2');S.go('promos');return ok(command,'Promociones para 2')}
    if(/^(?:ir a |abrir |ver )?(?:promos?(?: exclusivas)?|promociones(?: exclusivas)?)$/.test(s)){S.setVf('all');S.go('promos');return ok(command,'Promos exclusivas')}
    if(/local/.test(s)){S.go('locales');return ok(command,'Abriendo locales')}
    const category=CATS.find(([key,name])=>s===norm(name)||s===norm('ver '+name)||s===norm('ir a '+name)||s===norm('categoria '+name))
    if(category){S.go('cat',category[0]);return ok(command,'Mostrando '+category[1])}
    if(/^(?:ir a |abrir |ver )?menu$/.test(s)){S.go('menu');return ok(command,'Abriendo el menú')}
    if(/sesion|ingresar/.test(s)){S.go('login');return ok(command,'Abriendo inicio de sesión')}
    if(/favorit/.test(s)){S.go('favs');return ok(command,'Abriendo favoritos')}
    if(/carrito/.test(s)){S.setM({t:'cart'});return ok(command,'Abriendo el carrito')}
    if(/pedido|segui/.test(s)){S.setM({t:'track'});return ok(command,'Abriendo seguimiento')}
    if(/lealtad|puntos/.test(s)){S.go('loy');return ok(command,'Abriendo el programa de lealtad')}
    if(/accesibilidad/.test(s)){S.setM({t:'a11y'});return ok(command,'Abriendo accesibilidad')}
    if(/inicio|pagina principal/.test(s)){S.go('home');return ok(command,'Volviendo al inicio')}
    const explicitChoice=s.match(/^(?:elige|selecciona|abre|pulsa|presiona|haz clic en)\s+(.+)/)
    if(explicitChoice){
      const result=activateVisibleChoice(explicitChoice[1])
      if(result==='activated')return ok(command,'He activado '+explicitChoice[1])
      if(result==='ambiguous')return fail(command,'Hay varias opciones con ese nombre. Indica el nombre completo del producto o del local.')
    }
    const matches=matchProduct(command),productMatch=matches[0]
    if(productMatch&&productMatch.score>=.6&&matches[1]?.score===productMatch.score){
      return fail(command,'Encontré varios productos parecidos. Di el nombre completo del producto para elegirlo.')
    }
    if(productMatch&&productMatch.score>=.6&&(/^(agregar|agrega|anadir|anade|pon|personalizar|configurar|quiero|elige|selecciona|escoge|abrir|ver)\s+/.test(s)||productMatch.score>=.85)){
      S.openProduct(productMatch.item)
      return ok(command,'Abriendo '+productMatch.item.n+'. Te guiaré para personalizarlo.')
    }
    if(/^(buscar|busca|encuentra)\s+/.test(s)){
      const query=command.replace(/^(buscar|busca|encuentra)\s*/i,'')
      S.setQ(query);S.setSq(true);S.setM(null)
      return ok(command,'Buscando '+query)
    }
    return fail(command,S.view==='product'
      ?'No entendí ese paso. Puedes decir “opciones de hamburguesa”, “hamburguesa mediana”, “siguiente paso” o “agregar al carrito”.'
      :'No entendí ese comando. Prueba “ir al menú”, “abrir carrito” o “opciones visibles”.')
  }
  runR.current=run
  function disableHandsFree(resetStatus=true){
    handsFreeRef.current=false
    replyPending.current=false
    processingUtterance.current=false
    clearTimeout(restartTimer.current)
    const recognition=rec.current
    rec.current=null
    setHandsFree(false)
    if(recognition){try{recognition.abort()}catch(error){setFb('No se pudo detener el micrófono: '+error.message)}}
    if(resetStatus)setVst('idle')
  }
  function startRecognition(continuous=false){
    if(rec.current)return true
    if(!window.isSecureContext){setVst('error:insecure');setFb('El micrófono requiere HTTPS o localhost.');return false}
    const Recognition=window.SpeechRecognition||window.webkitSpeechRecognition
    if(!Recognition){setVst('error:unsupported');setFb('Este navegador no ofrece reconocimiento de voz. Usa el comando escrito o prueba Chrome/Edge.');return false}
    setFb('');setVst('processing')
    const recognition=new Recognition()
    recognition.lang='es-PE'
    recognition.continuous=continuous
    recognition.interimResults=false
    recognition.maxAlternatives=1
    recognition.onstart=()=>{setVst('listening');setFb('')}
    recognition.onresult=event=>{
      if(processingUtterance.current)return
      const transcript=event.results?.[event.resultIndex]?.[0]?.transcript?.trim()
      if(!transcript){setVst('error:no-speech');setFb('No detecté palabras. Inténtalo otra vez o escribe tu comando.');return}
      processingUtterance.current=true
      if(handsFreeRef.current)pauseHandsFree()
      runR.current(transcript)
    }
    recognition.onerror=event=>{
      if(!handsFreeRef.current)return
      const messages={
        'not-allowed':'El permiso del micrófono está bloqueado. Habilítalo en los permisos del sitio.',
        'service-not-allowed':'El servicio de reconocimiento de voz está bloqueado por el navegador.',
        'audio-capture':'No se detectó un micrófono disponible.',
        'network':'No se pudo conectar al servicio de reconocimiento de voz. Revisa la conexión o usa el comando escrito.',
        'no-speech':'No detecté voz. Mantendré la escucha activa.',
        'language-not-supported':'El navegador no admite reconocimiento en español de Perú.'
      }
      setVst('error:'+event.error)
      setFb(messages[event.error]||'Falló el reconocimiento de voz ('+event.error+'). Puedes escribir el comando.')
      if(['not-allowed','service-not-allowed','audio-capture','language-not-supported','network'].includes(event.error))disableHandsFree(false)
    }
    recognition.onend=()=>{
      if(rec.current===recognition)rec.current=null
      if(handsFreeRef.current&&!replyPending.current)scheduleRestart()
      else if(!handsFreeRef.current)setVst(state=>state==='listening'?'idle':state)
    }
    rec.current=recognition
    try{recognition.start();return true}
    catch(error){
      rec.current=null;setVst('error:start')
      setFb('No se pudo iniciar el micrófono. Revisa los permisos del navegador y vuelve a intentar.')
      return false
    }
  }
  startRecognitionRef.current=startRecognition
  const setHandsFreeMode=enabled=>{
    if(!enabled){disableHandsFree();return true}
    handsFreeRef.current=true
    replyPending.current=false
    processingUtterance.current=false
    setHandsFree(true)
    const started=startRecognition(true)
    if(!started){handsFreeRef.current=false;setHandsFree(false)}
    return started
  }
  useEffect(()=>()=> {
    handsFreeRef.current=false
    clearTimeout(restartTimer.current)
    if(rec.current)rec.current.abort()
    rec.current=null
  },[])
  return <Ctx.Provider value={{vst,fb,history,run,handsFree,setHandsFreeMode,speakResponse:announce,stopVoicePlayback,pauseVoicePlayback,recommendation,registerProductVoiceHandler}}>
    {children}
  </Ctx.Provider>
}
