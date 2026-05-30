import { useState } from 'react'
import { HashRouter, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import GlobalSearch from '@/components/shared/GlobalSearch'
import { Toaster } from '@/components/ui/sonner'
import { AttendancesList } from '@/pages/AttendancesList'
import { ContactDetail } from '@/pages/ContactDetail'
import { ContactsList } from '@/pages/ContactsList'
import { Dashboard } from '@/pages/Dashboard'
import { EventDetail } from '@/pages/EventDetail'
import { EventsList } from '@/pages/EventsList'
import { RegistrationsList } from '@/pages/RegistrationsList'
import { SessionDetail } from '@/pages/SessionDetail'
import { SessionsList } from '@/pages/SessionsList'
import { ScanPage } from '@/pages/ScanPage'
import { VenueDetail } from '@/pages/VenueDetail'
import { VenuesList } from '@/pages/VenuesList'

function AppRoutes() {
  const [searchOpen, setSearchOpen] = useState(false)

  return (
    <>
      <Routes>
        <Route element={<AppLayout onSearchOpen={() => setSearchOpen(true)} />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/events" element={<EventsList />} />
          <Route path="/events/:id" element={<EventDetail />} />
          <Route path="/events/:id/sessions/:sessionId" element={<SessionDetail />} />
          <Route path="/sessions" element={<SessionsList />} />
          <Route path="/registrations" element={<RegistrationsList />} />
          <Route path="/attendances" element={<AttendancesList />} />
          <Route path="/scan" element={<ScanPage />} />
          <Route path="/venues" element={<VenuesList />} />
          <Route path="/venues/:id" element={<VenueDetail />} />
          <Route path="/contacts" element={<ContactsList />} />
          <Route path="/contacts/:id" element={<ContactDetail />} />
        </Route>
      </Routes>
      <GlobalSearch open={searchOpen} onOpenChange={setSearchOpen} />
      <Toaster position="top-right" />
    </>
  )
}

export default function App() {
  return (
    <HashRouter>
      <AppRoutes />
    </HashRouter>
  )
}
