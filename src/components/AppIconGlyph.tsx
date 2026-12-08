import {
  Activity,
  Aperture,
  BookOpen,
  Box,
  Calculator,
  Calendar,
  Camera,
  Car,
  CheckSquare,
  Clock,
  Compass,
  CreditCard,
  FileText,
  Folder,
  Gamepad2,
  Globe,
  Hash,
  Headphones,
  Image,
  Key,
  Landmark,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Phone,
  Play,
  Send,
  Settings,
  Shield,
  ShoppingBag,
  StickyNote,
  Wallet,
  Wind,
} from 'lucide-react';

interface AppIconGlyphProps {
  iconKey: string;
  className?: string;
}

export function AppIconGlyph({ iconKey, className = 'w-4 h-4' }: AppIconGlyphProps) {
  switch (iconKey) {
    case 'phone':
      return <Phone className={className} />;
    case 'message':
      return <MessageCircle className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'send':
      return <Send className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'hash':
      return <Hash className={className} />;
    case 'file-text':
      return <FileText className={className} />;
    case 'calendar':
      return <Calendar className={className} />;
    case 'sticky-note':
      return <StickyNote className={className} />;
    case 'check-square':
      return <CheckSquare className={className} />;
    case 'book-open':
      return <BookOpen className={className} />;
    case 'landmark':
      return <Landmark className={className} />;
    case 'wallet':
      return <Wallet className={className} />;
    case 'credit-card':
      return <CreditCard className={className} />;
    case 'music':
      return <Music className={className} />;
    case 'play':
      return <Play className={className} />;
    case 'camera':
      return <Camera className={className} />;
    case 'headphones':
      return <Headphones className={className} />;
    case 'image':
      return <Image className={className} />;
    case 'map-pin':
      return <MapPin className={className} />;
    case 'car':
      return <Car className={className} />;
    case 'activity':
      return <Activity className={className} />;
    case 'wind':
      return <Wind className={className} />;
    case 'aperture':
      return <Aperture className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'shopping-bag':
      return <ShoppingBag className={className} />;
    case 'compass':
      return <Compass className={className} />;
    case 'key':
      return <Key className={className} />;
    case 'calculator':
      return <Calculator className={className} />;
    case 'settings':
      return <Settings className={className} />;
    case 'clock':
      return <Clock className={className} />;
    case 'folder':
      return <Folder className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    default:
      return <Box className={className} />;
  }
}
