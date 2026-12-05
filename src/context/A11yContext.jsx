import { createContext, useContext, useEffect, useState } from 'react'
import { useLS } from './useLS'
export const A0={m:'std',fs:100,sp:false,hl:false,simple:false,fv:true,hoverRead:false,speechRate:1}
const Ctx=createContext()
export const useA11y=()=>useContext(Ctx)
const speechListeners=new Set()
let speechStatus='Lectura detenida'
let activeSpeechLabel=''
let speechGeneration=0
let speechRate=1
const publishSpeechStatus=status=>{
  speechStatus=status
  speechListeners.forEach(listener=>listener(status))
}
export const setSpeechRate=rate=>{
  speechRate=Math.min(1.5,Math.max(.6,Number(rate)||1))
  return speechRate
}
export const speak=(t,onEnd)=>{
  const text=String(t||'').trim()
  const generation=++speechGeneration
  const complete=()=>{if(generation===speechGeneration)onEnd?.()}
  if(!text){publishSpeechStatus('No hay contenido para leer.');complete();return false}
  if(typeof window==='undefined'||!('speechSynthesis' in window)||typeof window.SpeechSynthesisUtterance!=='function'){
    publishSpeechStatus('Lectura en voz alta no disponible en este navegador.')
    complete()
    return false
  }
  window.speechSynthesis.cancel()
  activeSpeechLabel=text.slice(0,100)
  const u=new window.SpeechSynthesisUtterance(text)
  u.lang='es-PE'
  u.rate=speechRate
  u.onstart=()=>publishSpeechStatus(`Leyendo: ${activeSpeechLabel}`)
  u.onend=()=>{publishSpeechStatus(`Lectura completada: ${activeSpeechLabel}`);complete()}
  u.onerror=event=>{
    if(event.error!=='canceled'&&event.error!=='interrupted')publishSpeechStatus(`No se pudo completar la lectura de: ${activeSpeechLabel}`)
    complete()
  }
  publishSpeechStatus(`Preparando lectura: ${activeSpeechLabel}`)
  window.speechSynthesis.speak(u)
  return true
}
export const stopSpeaking=(updateStatus=true)=>{
  if(typeof window==='undefined'||!('speechSynthesis' in window))return false
  speechGeneration++
  window.speechSynthesis.cancel()
  if(updateStatus)publishSpeechStatus('Lectura detenida')
  return true
}
export const pauseSpeaking=()=>{
  if(typeof window==='undefined'||!('speechSynthesis' in window)){
    publishSpeechStatus('Lectura en voz alta no disponible en este navegador.')
    return false
  }
  if(window.speechSynthesis.paused){
    window.speechSynthesis.resume()
    publishSpeechStatus(`Leyendo: ${activeSpeechLabel}`)
    return true
  }
  if(window.speechSynthesis.speaking){
    window.speechSynthesis.pause()
    publishSpeechStatus(`Lectura pausada: ${activeSpeechLabel}`)
    return true
  }
  publishSpeechStatus('Inicia la lectura antes de pausarla.')
  return false
}
export function A11yProvider({children}){
  const[a,setA]=useLS('bb_a11y',A0)
  const[reading,setReading]=useState(speechStatus)
  const[audit,setAudit]=useState({status:'idle'})
  useEffect(()=>{const r=document.documentElement;r.dataset.m=a.m;r.style.fontSize=a.fs+'%';r.dataset.sp=a.sp?'on':'off';r.dataset.hl=a.hl?'on':'off';r.dataset.simple=a.simple?'on':'off';r.dataset.fv=a.fv?'on':'off';setSpeechRate(a.speechRate)},[a])
  useEffect(()=>{
    speechListeners.add(setReading)
    return()=>speechListeners.delete(setReading)
  },[])
  const reset=()=>setA(A0)
  return <Ctx.Provider value={{a,setA,reset,speak,stopSpeaking,pauseSpeaking,setSpeechRate,reading,audit,setAudit}}>{children}</Ctx.Provider>
}
