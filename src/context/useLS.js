import { useState, useEffect } from 'react'
export const ls=(k,d)=>{try{const v=localStorage.getItem(k);return v?JSON.parse(v):d}catch{return d}}
export function useLS(k,d,normalize){
  const[s,set]=useState(()=>{
    const stored=ls(k,d)
    return normalize?normalize(stored):stored
  })
  useEffect(()=>{try{localStorage.setItem(k,JSON.stringify(s))}catch{}},[k,s])
  return [s,set]
}
