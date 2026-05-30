import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { Separator } from '@/components/ui/separator'
import { ContactsService } from '@/generated/services/ContactsService'
import { Vibe_eventsService } from '@/generated/services/Vibe_eventsService'
import { Vibe_sessionsService } from '@/generated/services/Vibe_sessionsService'
import { Vibe_venuesService } from '@/generated/services/Vibe_venuesService'

interface Crumb {
  label: string
  to?: string
}

export function Breadcrumbs() {
  const location = useLocation()
  const { id, sessionId } = useParams<{ id?: string; sessionId?: string }>()
  const [labels, setLabels] = useState<{ event?: string; venue?: string; contact?: string; session?: string }>({})

  useEffect(() => {
    let isMounted = true

    const loadLabels = async () => {
      const nextLabels: { event?: string; venue?: string; contact?: string; session?: string } = {}

      if (location.pathname.startsWith('/events/') && id) {
        const result = await Vibe_eventsService.get(id)
        nextLabels.event = result.data?.vibe_name ?? 'Event'
      }

      if (location.pathname.startsWith('/venues/') && id) {
        const result = await Vibe_venuesService.get(id)
        nextLabels.venue = result.data?.vibe_name ?? 'Venue'
      }

      if (location.pathname.startsWith('/contacts/') && id) {
        const result = await ContactsService.get(id)
        nextLabels.contact = result.data?.fullname ?? 'Contact'
      }

      if (location.pathname.includes('/sessions/') && sessionId) {
        const result = await Vibe_sessionsService.get(sessionId)
        nextLabels.session = result.data?.vibe_title ?? 'Session'
      }

      if (isMounted) {
        setLabels(nextLabels)
      }
    }

    void loadLabels()

    return () => {
      isMounted = false
    }
  }, [id, location.pathname, sessionId])

  const crumbs = useMemo<Crumb[]>(() => {
    if (location.pathname === '/') {
      return [{ label: 'Dashboard' }]
    }

    if (location.pathname.includes('/sessions/') && id && sessionId) {
      return [
        { label: 'Home', to: '/' },
        { label: 'Events', to: '/events' },
        { label: labels.event ?? 'Event', to: `/events/${id}` },
        { label: labels.session ?? 'Session' },
      ]
    }

    if (location.pathname.startsWith('/events/') && id) {
      return [
        { label: 'Home', to: '/' },
        { label: 'Events', to: '/events' },
        { label: labels.event ?? 'Event' },
      ]
    }

    if (location.pathname.startsWith('/venues/') && id) {
      return [
        { label: 'Home', to: '/' },
        { label: 'Venues', to: '/venues' },
        { label: labels.venue ?? 'Venue' },
      ]
    }

    if (location.pathname.startsWith('/contacts/') && id) {
      return [
        { label: 'Home', to: '/' },
        { label: 'Contacts', to: '/contacts' },
        { label: labels.contact ?? 'Contact' },
      ]
    }

    const section = location.pathname.split('/')[1] ?? ''

    return [
      { label: 'Home', to: '/' },
      { label: section.charAt(0).toUpperCase() + section.slice(1) },
    ]
  }, [id, labels.contact, labels.event, labels.session, labels.venue, location.pathname, sessionId])

  return (
    <nav className="flex items-center text-sm text-muted-foreground">
      {crumbs.map((crumb, index) => (
        <div key={`${crumb.label}-${index}`} className="flex items-center">
          {index > 0 && <Separator orientation="vertical" className="mx-3 h-4" />}
          {crumb.to && index < crumbs.length - 1 ? (
            <Link to={crumb.to} className="transition-colors hover:text-foreground">
              {crumb.label}
            </Link>
          ) : (
            <span className={index === crumbs.length - 1 ? 'font-medium text-foreground' : undefined}>{crumb.label}</span>
          )}
        </div>
      ))}
    </nav>
  )
}
