import { Calendar, ChevronLeft, ChevronRight, ClipboardList, LayoutDashboard, MapPin, QrCode, ScanLine, Ticket, Users } from 'lucide-react'
import { motion } from 'framer-motion'
import { Link, useLocation } from 'react-router-dom'
import { cn } from '@/lib/utils'

interface SidebarProps {
  sidebarOpen: boolean
  onToggle: () => void
}

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/events', label: 'Events', icon: Calendar },
  { to: '/sessions', label: 'Sessions', icon: ClipboardList },
  { to: '/registrations', label: 'Registrations', icon: Ticket },
  { to: '/attendances', label: 'Attendances', icon: QrCode },
  { to: '/venues', label: 'Venues', icon: MapPin },
  { to: '/contacts', label: 'Contacts', icon: Users },
  { to: '/scan', label: 'Scan & Check-In', icon: ScanLine },
]

export function Sidebar({ sidebarOpen, onToggle }: SidebarProps) {
  const location = useLocation()

  return (
    <motion.aside
      animate={{ width: sidebarOpen ? 260 : 64 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="flex h-screen shrink-0 flex-col overflow-hidden bg-slate-900 text-slate-100 dark:bg-slate-950"
    >
      <div className="flex h-14 items-center px-3">
        <Link to="/" className={cn('flex items-center gap-3 overflow-hidden', !sidebarOpen && 'justify-center')}>
          <div className="flex size-9 items-center justify-center rounded-xl bg-slate-700 font-semibold text-white">
            VE
          </div>
          {sidebarOpen && <span className="truncate text-sm font-semibold">Vibe Events</span>}
        </Link>
      </div>

      <nav className="flex-1 space-y-2 px-2 py-4">
        {navItems.map(({ to, label, icon: Icon }) => {
          const isActive = to === '/' ? location.pathname === '/' : location.pathname.startsWith(to)

          return (
            <Link
              key={to}
              to={to}
              className={cn(
                'flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-slate-800',
                isActive ? 'bg-slate-700 text-white' : 'text-slate-300',
                !sidebarOpen && 'justify-center px-0',
              )}
            >
              <Icon className="size-5 shrink-0" />
              {sidebarOpen && <span>{label}</span>}
            </Link>
          )
        })}
      </nav>

      <div className="p-2">
        <button
          type="button"
          onClick={onToggle}
          className={cn(
            'flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800 hover:text-white',
            !sidebarOpen && 'justify-center px-0',
          )}
          aria-label={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
        >
          {sidebarOpen ? <ChevronLeft className="size-5" /> : <ChevronRight className="size-5" />}
          {sidebarOpen && <span>Collapse</span>}
        </button>
      </div>
    </motion.aside>
  )
}
