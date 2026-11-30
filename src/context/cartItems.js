export function replaceCartItem(cart,editKey,replacement,collisionKey){
  const index=cart.findIndex(item=>item.k===editKey)
  if(index<0)return {found:false,cart}
  const keys=new Set(cart.filter((_,itemIndex)=>itemIndex!==index).map(item=>item.k))
  let key=replacement.k
  if(keys.has(key)){
    key=collisionKey
    let suffix=1
    while(keys.has(key))key=`${collisionKey}-${suffix++}`
  }
  const updated={...replacement,k:key}
  return {found:true,cart:cart.map((item,itemIndex)=>itemIndex===index?updated:item)}
}
