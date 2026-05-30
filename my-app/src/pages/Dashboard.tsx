import { Activity, BarChart3, Calendar, MapPin, Users, Zap } from 'lucide-react'
import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { EventCard } from '@/components/events/EventCard'
import { PageTransition } from '@/components/shared/PageTransition'
import { StatsCard } from '@/components/shared/StatsCard'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useContacts } from '@/hooks/useContacts'
import { useEvents } from '@/hooks/useEvents'
import { useRegistrations } from '@/hooks/useRegistrations'
import { useSessions } from '@/hooks/useSessions'
import { useVenues } from '@/hooks/useVenues'

export function Dashboard() {
  const { events, isLoading: eventsLoading } = useEvents()
  const { venues } = useVenues()
  const { contacts } = useContacts()
  const { registrations } = useRegistrations()
  const { sessions } = useSessions()

  const now = new Date()
  const upcoming = events
    .filter((event) => event.vibe_start_date && new Date(event.vibe_start_date) >= now)
    .sort((a, b) => new Date(a.vibe_start_date!).getTime() - new Date(b.vibe_start_date!).getTime())
    .slice(0, 4)

  const recentRegistrations = registrations.slice(0, 5)

  const registrationsByEvent = useMemo(() => {
    const counts = new Map<string, number>()
    registrations.forEach((reg) => {
      const eventName = events.find((e) => e.vibe_eventid === reg._vibe_event_value)?.vibe_name
        ?? reg.vibe_eventname
        ?? 'Unknown'
      counts.set(eventName, (counts.get(eventName) ?? 0) + 1)
    })
    return Array.from(counts, ([name, count]) => ({ name, count }))
  }, [registrations, events])

  const sessionsByEvent = useMemo(() => {
    const counts = new Map<string, number>()
    sessions.forEach((session) => {
      const eventName = events.find((e) => e.vibe_eventid === session._vibe_event_value)?.vibe_name
        ?? session.vibe_eventname
        ?? 'Unknown'
      counts.set(eventName, (counts.get(eventName) ?? 0) + 1)
    })
    return Array.from(counts, ([name, count]) => ({ name, count }))
  }, [sessions, events])

  return (
    <PageTransition>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="mt-1 text-muted-foreground">
            {upcoming.length > 0
              ? `${upcoming.length} upcoming event${upcoming.length !== 1 ? 's' : ''} scheduled`
              : 'Welcome to Vibe Events'}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <StatsCard title="Events" value={events.length} icon={<Calendar className="size-6" />} href="/events" />
          <StatsCard title="Upcoming" value={upcoming.length} icon={<Zap className="size-6" />} href="/events?scope=upcoming" />
          <StatsCard title="Sessions" value={sessions.length} icon={<BarChart3 className="size-6" />} href="/sessions" />
          <StatsCard title="Registrations" value={registrations.length} icon={<Activity className="size-6" />} href="/registrations" />
          <StatsCard title="Venues" value={venues.length} icon={<MapPin className="size-6" />} href="/venues" />
          <StatsCard title="Contacts" value={contacts.length} icon={<Users className="size-6" />} href="/contacts" />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Registrations by Event</CardTitle>
            </CardHeader>
            <CardContent className="h-80">
              {registrationsByEvent.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No registration data available.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={registrationsByEvent} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" className="text-muted-foreground" tickLine={false} axisLine={false} />
                    <YAxis className="text-muted-foreground" tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sessions Timeline</CardTitle>
            </CardHeader>
            <CardContent className="h-80">
              {sessionsByEvent.length === 0 ? (
                <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                  No session data available.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sessionsByEvent} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="name" className="text-muted-foreground" tickLine={false} axisLine={false} />
                    <YAxis className="text-muted-foreground" tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#0f766e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Upcoming Events</h2>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/events">View all →</Link>
            </Button>
          </div>
          {eventsLoading ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[1, 2, 3, 4].map((index) => (
                <Skeleton key={index} className="h-48" />
              ))}
            </div>
          ) : upcoming.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {upcoming.map((event) => (
                <EventCard key={event.vibe_eventid} event={event} />
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed py-12 text-center">
              <p className="text-muted-foreground">No upcoming events.</p>
              <Button variant="link" asChild className="mt-2">
                <Link to="/events">Create one →</Link>
              </Button>
            </div>
          )}
        </div>

        {recentRegistrations.length > 0 && (
          <div>
            <h2 className="mb-4 text-lg font-semibold">Recent Registrations</h2>
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50">
                  <tr>
                    <th className="px-4 py-3 text-left font-medium">Attendee</th>
                    <th className="px-4 py-3 text-left font-medium">Event</th>
                    <th className="px-4 py-3 text-left font-medium">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {recentRegistrations.map((registration) => (
                    <tr key={registration.vibe_registrationid} className="border-t">
                      <td className="px-4 py-3 font-medium">
                        {registration.vibe_contactname ?? registration.vibe_name}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {registration.vibe_eventname ?? '—'}
                      </td>
                      <td className="px-4 py-3">
                        {registration.vibe_checked_in_on ? (
                          <span className="text-green-600 dark:text-green-400">Checked in</span>
                        ) : (
                          <span className="text-muted-foreground">Registered</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
