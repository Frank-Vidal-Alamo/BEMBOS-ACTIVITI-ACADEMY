import Modal from '../Modal'
import AppIcon from '../AppIcon'

const DEFAULT_LINKS={
  ios:'https://apps.apple.com/pe/search?term=Bembos',
  android:'https://play.google.com/store/search?q=Bembos&c=apps'
}

export default function ArNoticeModal({onClose,onSimulate,appLinks=DEFAULT_LINKS}){
  const isAppleMobile=typeof navigator!=='undefined'&&/iPhone|iPad|iPod/i.test(navigator.userAgent)
  const storeLink=isAppleMobile
    ?appLinks.ios||DEFAULT_LINKS.ios
    :appLinks.android||DEFAULT_LINKS.android
  return <Modal t="Experiencia de realidad aumentada" x={onClose}>
    <div className="ar-notice">
      <span className="ar-notice__icon" aria-hidden="true"><AppIcon name="Camera" size={27}/></span>
      <p className="mt-3 text-lg font-extrabold">La experiencia AR completa requiere la app móvil de Bembos.</p>
      <p className="mt-2 text-sm text-muted">Puedes descargar la app o probar ahora una simulación accesible en esta web. La simulación no representa una medición certificada del tamaño real.</p>
      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <a className="ghost inline-flex min-h-11 items-center justify-center gap-2 text-center" href={storeLink} target="_blank" rel="noreferrer">
          <AppIcon name="Download" size={17}/>Descargar app
        </a>
        <button type="button" className="btn btn-sun inline-flex min-h-11 items-center justify-center gap-2" onClick={onSimulate}>
          Simular en web<AppIcon name="ChevronRight" size={17}/>
        </button>
      </div>
      <p className="mt-2 text-xs text-muted">El enlace abre la tienda oficial de aplicaciones para buscar Bembos.</p>
    </div>
  </Modal>
}
