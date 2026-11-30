import { useState } from 'react'
import { useStore } from '../context/StoreContext'
import { ls } from '../context/useLS'

export default function Login(){
  const{user,setUser,go,toast}=useStore()
  const[tab,setTab]=useState('in'),[f,setF]=useState({n:'',e:'',p:''}),[sh,setSh]=useState(false),[fg,setFg]=useState(false),[sent,setSent]=useState(false),[msg,setMsg]=useState('')
  const em=/^\S+@\S+\.\S+$/.test(f.e),pw=f.p.length>=6&&/\d/.test(f.p),nm=f.n.trim().length>=3
  const set=k=>e=>setF({...f,[k]:e.target.value})
  const V=(touched,ok,m)=>touched?(ok?<span className="okm">✔ Correcto</span>:<span className="err">⚠ {m}</span>):null
  if(user)return <div className="max-w-xl mx-auto p-4"><h1 className="text-3xl font-extrabold my-3">Hola, {user.n}</h1><p>{user.e}</p><button className="btn mt-3" onClick={()=>{setUser(null);toast('Sesión cerrada')}}>Cerrar sesión</button></div>
  const submit=()=>{
    setMsg('')
    const us=ls('bb_users',[])
    if(tab==='up'){
      if(!(nm&&em&&pw))return setMsg('Completa los campos correctamente.')
      if(us.find(u=>u.e===f.e))return setMsg('Ese correo ya tiene cuenta. Inicia sesión.')
      localStorage.setItem('bb_users',JSON.stringify([...us,f]));setUser({n:f.n,e:f.e});toast('✔ Cuenta creada');go('home')
    }else{
      const u=us.find(u=>u.e===f.e&&u.p===f.p)
      if(!u)return setMsg('Correo o contraseña incorrectos, o aún no tienes cuenta.')
      setUser({n:u.n,e:u.e});toast('✔ Bienvenido, '+u.n);go('home')
    }
  }
  return <div className="max-w-5xl mx-auto p-4 grid md:grid-cols-2 gap-8">
    <div>
      <h1 className="text-3xl font-extrabold my-3 uppercase">{fg?'Recuperar contraseña':tab==='in'?'Iniciar sesión':'Crear cuenta'}</h1>
      {fg?(sent?<p className="okm" role="status">✔ Enviamos instrucciones a {f.e}.</p>:<form onSubmit={e=>{e.preventDefault();setSent(true)}}>
        <label htmlFor="fe" className="font-bold text-sm">Correo electrónico</label><input id="fe" className="field" value={f.e} onChange={set('e')}/>{V(f.e,em,'Correo no válido')}
        <div><button className="btn mt-3" type="submit" disabled={!em}>Enviar instrucciones</button></div></form>)
      :<form onSubmit={e=>{e.preventDefault();submit()}}>
        {tab==='up'&&<><label htmlFor="ln" className="font-bold text-sm">Nombre</label><input id="ln" className="field" value={f.n} onChange={set('n')}/>{V(f.n,nm,'Mínimo 3 letras')}</>}
        <label htmlFor="le" className="font-bold text-sm block mt-3">Correo electrónico *</label><input id="le" type="email" className="field" placeholder="Ej. nombre@mail.com" value={f.e} onChange={set('e')}/>{V(f.e,em,'Correo no válido')}
        <label htmlFor="lp" className="font-bold text-sm block mt-3">Contraseña *</label>
        <div className="flex gap-2"><input id="lp" type={sh?'text':'password'} className="field" value={f.p} onChange={set('p')}/><button type="button" className="ghost whitespace-nowrap" aria-pressed={sh} onClick={()=>setSh(!sh)}>{sh?'🙈 Ocultar':'👁 Mostrar'}</button></div>{V(f.p,pw,'Mínimo 6 caracteres y un número')}
        <p className="err mt-2" role="alert">{msg&&'⚠ '+msg}</p>
        {tab==='in'&&<button type="button" className="link text-sm text-brand block my-2" onClick={()=>setFg(true)}>Olvidé mi contraseña</button>}
        <button className="btn w-full mt-2" type="submit">{tab==='in'?'Iniciar sesión':'Crear cuenta'}</button></form>}
      {fg&&<button className="link text-sm text-brand mt-3" onClick={()=>{setFg(false);setSent(false)}}>← Volver</button>}
    </div>
    <div className="bg-soft rounded-2xl p-6">
      <h2 className="text-2xl font-extrabold mb-2">{tab==='in'?'¿Nuevo en Bembos?':'¿Ya tienes cuenta?'}</h2>
      <ul className="list-disc pl-5 mb-4"><li>Compras más ágiles</li><li>Guarda tus direcciones</li><li>Seguimiento de pedidos</li><li>Lista de favoritos y puntos</li></ul>
      <button className="btn" onClick={()=>{setTab(tab==='in'?'up':'in');setFg(false);setMsg('')}}>{tab==='in'?'Crear cuenta':'Ya tengo cuenta'}</button>
    </div>
  </div>
}
