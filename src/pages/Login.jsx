import { useStore } from '../context/StoreContext'

export default function Login(){
  const { user, setUser, go, toast } = useStore()
  const startDemo = () => {
    setUser({ n: 'Cliente de prueba', e: 'cliente@example.test' })
    toast('Sesión demostrativa iniciada.')
    go('home')
  }
  const endDemo = () => {
    setUser(null)
    toast('Sesión demostrativa cerrada.')
  }

  return <div className="mx-auto max-w-xl p-4">
    <h1 className="my-3 text-3xl font-extrabold">{user ? `Hola, ${user.n}` : 'Cuenta demostrativa'}</h1>
    {user ? <>
      <p className="text-sm text-muted">Estás usando un perfil ficticio durante esta visita.</p>
      <button className="btn mt-4" onClick={endDemo}>Cerrar sesión</button>
    </> : <>
      <p className="text-sm text-muted">Usa un perfil ficticio para recorrer la tienda. No necesitas correo ni contraseña.</p>
      <button className="btn mt-4" onClick={startDemo}>Entrar como cliente de prueba</button>
    </>}
  </div>
}
