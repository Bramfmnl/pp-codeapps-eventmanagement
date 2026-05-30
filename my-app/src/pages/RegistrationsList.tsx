import { Search, Ticket } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageTransition } from '@/components/shared/PageTransition'
import { ViewToolbar } from '@/components/shared/ViewToolbar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useContacts } from '@/hooks/useContacts'
import { useEvents } from '@/hooks/useEvents'
import { useRegistrations } from '@/hooks/useRegistrations'
import { useViewConfig } from '@/hooks/useViewConfig'
import { formatDateTime } from '@/lib/utils'

const availableColumns = [
  { key: 'contact', label: 'Contact Name' },
  { key: 'event', label: 'Event' },
  { key: 'registration_date', label: 'Registration Date' },
  { key: 'status', label: 'Status' },
]

function getStatusBadge(checkedIn: boolean) {
  return checkedIn
    ? <Badge className="bg-green-600 text-white hover:bg-green-600">Checked In</Badge>
    : <Badge variant="secondary">Registered</Badge>
}

export function RegistrationsList() {
  const navigate = useNavigate()
  const { registrations, isLoading } = useRegistrations()
  const { contacts } = useContacts()
  const { events } = useEvents()
  const [search, setSearch] = useState('')
  const { mode, columns, handleModeChange, handleColumnsChange } = useViewConfig('registrations', 'grid', availableColumns)

  const contactNames = useMemo(() => new Map(
    contacts.map((contact) => [contact.contactid, contact.fullname ?? (`${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim() || 'Unknown Contact')]),
  ), [contacts])
  const eventNames = useMemo(() => new Map(events.map((event) => [event.vibe_eventid, event.vibe_name ?? '—'])), [events])

  const filtered = useMemo(() => {
    const normalizedSearch = search.toLowerCase()

    return registrations.filter((registration) => {
      if (!normalizedSearch) return true

      const contactName = registration._vibe_contact_value ? contactNames.get(registration._vibe_contact_value) ?? registration.vibe_contactname ?? 'Unknown Contact' : registration.vibe_contactname ?? 'Unknown Contact'
      const eventName = registration._vibe_event_value ? eventNames.get(registration._vibe_event_value) ?? registration.vibe_eventname ?? '—' : registration.vibe_eventname ?? '—'

      return [contactName, eventName, registration.vibe_name]
        .some((value) => (value ?? '').toLowerCase().includes(normalizedSearch))
    })
  }, [contactNames, eventNames, registrations, search])

  const enabledColumns = new Set(columns.filter((column) => column.enabled).map((column) => column.key))

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold">Registrations</h1>
          <ViewToolbar
            entityKey="registrations"
            mode={mode}
            onModeChange={handleModeChange}
            columns={columns}
            onColumnsChange={(nextColumns) => handleColumnsChange(nextColumns.filter((column) => column.enabled).map((column) => column.key))}
          />
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search registrations..."
            className="pl-8"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((index) => (
              <Skeleton key={index} className="h-36" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Ticket className="size-10" />}
            title="No registrations found"
            description="Try adjusting your search."
          />
        ) : mode === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((registration) => {
              const contactName = registration._vibe_contact_value ? contactNames.get(registration._vibe_contact_value) ?? registration.vibe_contactname ?? 'Unknown Contact' : registration.vibe_contactname ?? 'Unknown Contact'
              const eventName = registration._vibe_event_value ? eventNames.get(registration._vibe_event_value) ?? registration.vibe_eventname ?? '—' : registration.vibe_eventname ?? '—'

              return (
                <Card
                  key={registration.vibe_registrationid}
                  className="cursor-pointer transition-shadow hover:shadow-md"
                  onClick={() => {
                    if (registration._vibe_event_value) {
                      navigate(`/events/${registration._vibe_event_value}`)
                    }
                  }}
                >
                  <CardHeader className="space-y-2 pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold leading-tight">{contactName}</h3>
                        <p className="text-sm text-muted-foreground">{eventName}</p>
                      </div>
                      {getStatusBadge(Boolean(registration.vibe_checked_in_on))}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm text-muted-foreground">
                    <p>{formatDateTime(registration.vibe_registration_date ?? registration.createdon)}</p>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  {enabledColumns.has('contact') && <TableHead className="px-4">Contact Name</TableHead>}
                  {enabledColumns.has('event') && <TableHead className="px-4">Event</TableHead>}
                  {enabledColumns.has('registration_date') && <TableHead className="px-4">Registration Date</TableHead>}
                  {enabledColumns.has('status') && <TableHead className="px-4">Status</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((registration) => {
                  const contactName = registration._vibe_contact_value ? contactNames.get(registration._vibe_contact_value) ?? registration.vibe_contactname ?? 'Unknown Contact' : registration.vibe_contactname ?? 'Unknown Contact'
                  const eventName = registration._vibe_event_value ? eventNames.get(registration._vibe_event_value) ?? registration.vibe_eventname ?? '—' : registration.vibe_eventname ?? '—'

                  return (
                    <TableRow
                      key={registration.vibe_registrationid}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => {
                        if (registration._vibe_event_value) {
                          navigate(`/events/${registration._vibe_event_value}`)
                        }
                      }}
                    >
                      {enabledColumns.has('contact') && <TableCell className="px-4 font-medium">{contactName}</TableCell>}
                      {enabledColumns.has('event') && <TableCell className="px-4">{eventName}</TableCell>}
                      {enabledColumns.has('registration_date') && <TableCell className="px-4">{formatDateTime(registration.vibe_registration_date ?? registration.createdon)}</TableCell>}
                      {enabledColumns.has('status') && <TableCell className="px-4">{getStatusBadge(Boolean(registration.vibe_checked_in_on))}</TableCell>}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
