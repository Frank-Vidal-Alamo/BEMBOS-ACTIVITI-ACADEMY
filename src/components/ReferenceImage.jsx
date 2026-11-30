import { useEffect, useState } from 'react'

export default function ReferenceImage({src,alt,label,className=''}){
  const[failed,setFailed]=useState(false)
  useEffect(()=>setFailed(false),[src])
  if(failed)return <span className={'reference-image reference-image--fallback '+className} role="img" aria-label={alt}>{label}</span>
  return <img className={'reference-image '+className} src={src} alt={alt} loading="eager" onError={()=>setFailed(true)}/>
}
