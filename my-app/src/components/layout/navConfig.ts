import { Calendar, ClipboardList, LayoutDashboard, MapPin, QrCode, Ticket, Users } from 'lucide-react'

export const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/events', label: 'Events', icon: Calendar },
  { to: '/sessions', label: 'Sessions', icon: ClipboardList },
  { to: '/registrations', label: 'Registrations', icon: Ticket },
  { to: '/attendances', label: 'Attendances', icon: QrCode },
  { to: '/venues', label: 'Venues', icon: MapPin },
  { to: '/contacts', label: 'Contacts', icon: Users },
]
