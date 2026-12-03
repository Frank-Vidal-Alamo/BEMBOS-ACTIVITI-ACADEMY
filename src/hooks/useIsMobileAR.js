import { useEffect, useState } from 'react'

const QUERY_WIDTH='(max-width: 768px)'
const QUERY_POINTER='(pointer: coarse)'

export default function useIsMobileAR(){
  const[getMobileAR,setMobileAR]=useState(false)

  useEffect(()=>{
    const width=window.matchMedia(QUERY_WIDTH)
    const pointer=window.matchMedia(QUERY_POINTER)
    const update=()=>setMobileAR(width.matches&&pointer.matches)
    update()
    width.addEventListener('change',update)
    pointer.addEventListener('change',update)
    return()=>{
      width.removeEventListener('change',update)
      pointer.removeEventListener('change',update)
    }
  },[])

  return getMobileAR
}
