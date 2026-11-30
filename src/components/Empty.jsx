import AppIcon from './AppIcon'

export default function Empty({icon='Package',t,b,f}){
  return <div className="text-center p-8 border-2 border-dashed border-line rounded-2xl" role="status">
    <AppIcon name={icon} size={38} className="mx-auto text-brand"/><p className="my-2">{t}</p>
    {b&&<button className="btn" onClick={f}>{b}</button>}
  </div>
}
