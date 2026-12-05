import {
  Accessibility, ArrowLeft, BadgePercent, Banknote, Bike, Camera, Check,
  ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Clock3, Copy, CreditCard,
  Download, Drumstick, Flame, GlassWater, GraduationCap, Heart, House, Leaf, LocateFixed,
  Mail, MapPin, Menu, Mic, MicOff, Minus, Navigation, Package, Pause, Pencil, Phone, Play,
  Plus, ReceiptText, RotateCcw, Search, Sandwich, ShieldCheck, ShoppingBasket, ShoppingCart, Sparkles, Square,
  Ruler, Star, Store, TicketPercent, Trash2, TriangleAlert, UserRound, Wallet,
  UtensilsCrossed, X, Zap
} from 'lucide-react'

const ICONS={
  Accessibility,ArrowLeft,BadgePercent,Banknote,Bike,Camera,Check,ChevronLeft,
  ChevronRight,CircleAlert,CircleCheck,Clock3,Copy,CreditCard,Download,Drumstick,Flame,
  GlassWater,GraduationCap,Heart,House,Leaf,LocateFixed,Mail,MapPin,Menu,Mic,MicOff,
  Minus,Navigation,Package,Pause,Pencil,Phone,Play,Plus,ReceiptText,RotateCcw,Search,Sandwich,
  ShieldCheck,ShoppingBasket,ShoppingCart,Sparkles,Square,Star,Store,TicketPercent,
  Trash2,TriangleAlert,Ruler,UserRound,Wallet,UtensilsCrossed,X,Zap
}

export default function AppIcon({name,size=18,strokeWidth=2,className}){
  const Icon=ICONS[name]
  if(!Icon)throw new Error('Icono Lucide no registrado: '+name)
  return <Icon size={size} strokeWidth={strokeWidth} className={className} aria-hidden="true" focusable="false"/>
}
