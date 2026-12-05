function uniqueKey(keys, preferred, fallback){
  if(!keys.has(preferred))return preferred
  let key=fallback
  let suffix=1
  while(keys.has(key))key=`${fallback}-${suffix++}`
  return key
}

function sameConfiguration(first,second){
  if(first===second)return true
  if(Array.isArray(first)||Array.isArray(second)){
    if(!Array.isArray(first)||!Array.isArray(second)||first.length!==second.length)return false
    const ordered=[...second].sort()
    return [...first].sort().every((value,index)=>value===ordered[index])
  }
  if(!first||!second||typeof first!=='object'||typeof second!=='object')return false
  const keys=Object.keys(first)
  return keys.length===Object.keys(second).length
    &&keys.every(key=>Object.hasOwn(second,key)&&sameConfiguration(first[key],second[key]))
}

export function restoreCartItem(cart,line){
  const index=cart.findIndex(item=>item.id===line.id&&item.u===line.u
    &&(item.mode??null)===(line.mode??null)
    &&sameConfiguration(item.address??null,line.address??null)
    &&sameConfiguration(item.selection??null,line.selection??null)
    &&(line.selection!=null||item.o===line.o))
  if(index!==-1){
    return cart.map((item,i)=>i===index?{...item,q:item.q+line.q}:item)
  }
  const k=uniqueKey(new Set(cart.map(item=>item.k)),line.k,`${line.k}|separate`)
  return [...cart,{...line,k}]
}

export function repairCartKeys(cart){
  if(!Array.isArray(cart))return []
  if(new Set(cart.map(item=>item.k)).size===cart.length)return cart
  return cart.reduce((items,line)=>items.some(item=>item.k===line.k)
    ?restoreCartItem(items,line):[...items,line],[])
}

export function replaceCartItem(cart,editKey,replacement,collisionKey){
  const index=cart.findIndex(item=>item.k===editKey)
  if(index<0)return {found:false,cart}
  const keys=new Set(cart.filter((_,itemIndex)=>itemIndex!==index).map(item=>item.k))
  const key=uniqueKey(keys,replacement.k,collisionKey)
  const updated={...replacement,k:key}
  return {found:true,cart:cart.map((item,itemIndex)=>itemIndex===index?updated:item)}
}
