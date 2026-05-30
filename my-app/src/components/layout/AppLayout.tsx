import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { TopBar } from './TopBar'

interface AppLayoutProps {
  onSearchOpen: () => void
}

export function AppLayout({ onSearchOpen }: AppLayoutProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const location = useLocation()

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <Sidebar sidebarOpen={sidebarOpen} onToggle={() => setSidebarOpen((current) => !current)} />
      <motion.main layout transition={{ duration: 0.2, ease: 'easeOut' }} className="flex flex-1 flex-col overflow-hidden">
        <TopBar onSearchOpen={onSearchOpen} />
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
