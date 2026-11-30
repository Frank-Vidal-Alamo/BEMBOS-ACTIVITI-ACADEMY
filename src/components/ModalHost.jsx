import { useStore } from '../context/StoreContext'
import CartDrawer from './CartDrawer'
import AddressModal from './AddressModal'
import TrackingModal from './TrackingModal'
import RentModal from './RentModal'
import InfoModal from './InfoModal'
import AccessibilityPanel from './AccessibilityPanel'

export default function ModalHost(){
  const{m}=useStore()
  if(!m)return null
  switch(m.t){
    case 'cart':return <CartDrawer/>
    case 'addr':return <AddressModal/>
    case 'track':return <TrackingModal/>
    case 'rent':return <RentModal/>
    case 'info':return <InfoModal k={m.k}/>
    case 'a11y':return <AccessibilityPanel/>
    default:return null
  }
}
