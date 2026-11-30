export function isValidEmail(value){
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
}

export function isValidCardNumber(value){
  const digits=value.replace(/\D/g,'')
  if(digits.length<13||digits.length>19)return false
  let sum=0,doubleDigit=false
  for(let i=digits.length-1;i>=0;i--){
    let digit=Number(digits[i])
    if(doubleDigit){digit*=2;if(digit>9)digit-=9}
    sum+=digit;doubleDigit=!doubleDigit
  }
  return sum%10===0
}

export function isValidExpiry(value,now=new Date()){
  const match=/^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value.trim())
  if(!match)return false
  const month=Number(match[1]),year=2000+Number(match[2])
  return year>now.getFullYear()||(year===now.getFullYear()&&month>=now.getMonth()+1)
}

export function isValidSecurityCode(value){
  return /^\d{3,4}$/.test(value.trim())
}

export function formatCardNumber(value){
  return value.replace(/\D/g,'').slice(0,19).replace(/(.{4})/g,'$1 ').trim()
}
