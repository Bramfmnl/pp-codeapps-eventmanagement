import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Link, Outlet, useLocation } from 'react-router-dom'
import { Sheet, SheetContent } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'
import { navItems } from './navConfig'

interface AppLayoutProps {
  onSearchOpen: () => void
}

export function AppLayout({ onSearchOpen }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const location = useLocation()

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      <Sidebar sidebarOpen={sidebarOpen} onToggle={() => setSidebarOpen((current) => !current)} />
      <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
        <SheetContent side="left" className="w-72 border-slate-800 bg-slate-900 p-0 text-slate-100" showCloseButton={false}>
          <div className="flex h-14 items-center border-b border-slate-800 px-4">
            <Link to="/" className="flex items-center gap-3" onClick={() => setMobileMenuOpen(false)}>
              <div className="flex size-9 items-center justify-center rounded-xl bg-slate-700 font-semibold text-white">VE</div>
              <span className="text-sm font-semibold">Vibe Events</span>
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
                  )}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  <Icon className="size-5 shrink-0" />
                  <span>{label}</span>
                </Link>
              )
            })}
          </nav>
        </SheetContent>
      </Sheet>
      <motion.main layout transition={{ duration: 0.2, ease: 'easeOut' }} className="flex flex-1 flex-col overflow-hidden">
        <TopBar onSearchOpen={onSearchOpen} onMenuOpen={() => setMobileMenuOpen(true)} />
        <div className="flex-1 overflow-hidden">
          <AnimatePresence mode="wait">
            <motion.div key={location.pathname} className="h-full overflow-y-auto">
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.main>
    </div>
  )
}
