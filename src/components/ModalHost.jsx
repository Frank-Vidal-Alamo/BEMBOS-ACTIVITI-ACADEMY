import { useStore } from '../context/StoreContext'
import CartDrawer from './CartDrawer'
import AddressModal from './AddressModal'
import TrackingModal from './TrackingModal'
import RentModal from './RentModal'
import InfoModal from './InfoModal'
import AccessibilityPanel from './AccessibilityPanel'
import Modal from './Modal'
import QuickEditSheet from './mobile/QuickEditSheet'

export default function ModalHost(){
  const{m,setM}=useStore()
  if(!m)return null
  switch(m.t){
    case 'cart':return <CartDrawer/>
    case 'quick-edit':return <QuickEditSheet key={m.lineKey} lineKey={m.lineKey}/>
    case 'assistant':return <Modal t="Asistente Bembos" presentation="assistant" x={()=>setM(null)}/>
    case 'addr':return <AddressModal/>
    case 'track':return <TrackingModal/>
    case 'rent':return <RentModal/>
    case 'info':return <InfoModal k={m.k}/>
    case 'a11y':return <AccessibilityPanel/>
    default:return null
  }
}
