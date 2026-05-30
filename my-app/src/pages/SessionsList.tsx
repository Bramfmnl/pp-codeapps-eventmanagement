import { ClipboardList, ScanLine, Search } from 'lucide-react'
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
import { useEvents } from '@/hooks/useEvents'
import { useSessions } from '@/hooks/useSessions'
import { useViewConfig } from '@/hooks/useViewConfig'
import { formatDateTime } from '@/lib/utils'

const availableColumns = [
  { key: 'title', label: 'Session Title' },
  { key: 'event', label: 'Event' },
  { key: 'start_time', label: 'Start Time' },
  { key: 'end_time', label: 'End Time' },
  { key: 'room', label: 'Room' },
  { key: 'max_attendees', label: 'Max Attendees' },
]

export function SessionsList() {
  const navigate = useNavigate()
  const { sessions, isLoading } = useSessions()
  const { events } = useEvents()
  const [search, setSearch] = useState('')
  const { mode, columns, handleModeChange, handleColumnsChange } = useViewConfig('sessions', 'grid', availableColumns)

  const eventNames = useMemo(() => new Map(events.map((event) => [event.vibe_eventid, event.vibe_name ?? '—'])), [events])

  const filtered = useMemo(() => {
    const normalizedSearch = search.toLowerCase()

    return sessions.filter((session) => {
      if (!normalizedSearch) return true

      const eventName = session._vibe_event_value ? eventNames.get(session._vibe_event_value) ?? session.vibe_eventname ?? '—' : session.vibe_eventname ?? '—'
      const title = session.vibe_title ?? session.vibe_name ?? ''

      return [title, session.vibe_name, eventName, session.vibe_roomname]
        .some((value) => (value ?? '').toLowerCase().includes(normalizedSearch))
    })
  }, [eventNames, search, sessions])

  const enabledColumns = new Set(columns.filter((column) => column.enabled).map((column) => column.key))

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold">Sessions</h1>
          <ViewToolbar
            entityKey="sessions"
            mode={mode}
            onModeChange={handleModeChange}
            columns={columns}
            onColumnsChange={(nextColumns) => handleColumnsChange(nextColumns.filter((column) => column.enabled).map((column) => column.key))}
          />
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search sessions..."
            className="pl-8"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((index) => (
              <Skeleton key={index} className="h-40" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<ClipboardList className="size-10" />}
            title="No sessions found"
            description="Try adjusting your search."
          />
        ) : mode === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((session) => {
              const eventName = session._vibe_event_value ? eventNames.get(session._vibe_event_value) ?? session.vibe_eventname ?? '—' : session.vibe_eventname ?? '—'

              return (
                <Card
                  key={session.vibe_sessionid}
                  className="cursor-pointer transition-shadow hover:shadow-md"
                  onClick={() => {
                    if (session._vibe_event_value) {
                      navigate(`/events/${session._vibe_event_value}/sessions/${session.vibe_sessionid}`)
                    }
                  }}
                >
                  <CardHeader className="space-y-2 pb-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold leading-tight">{session.vibe_title ?? session.vibe_name ?? 'Untitled Session'}</h3>
                        {session.vibe_title && session.vibe_name && (
                          <p className="text-sm text-muted-foreground">{session.vibe_name}</p>
                        )}
                      </div>
                      <Badge variant="outline">{session.vibe_max_attendees ?? 'Open'}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2 text-sm text-muted-foreground">
                    <p>{eventName}</p>
                    <p>{formatDateTime(session.vibe_start_time)}</p>
                    <p>{session.vibe_roomname ?? 'Room TBD'}</p>
                    <div className="flex justify-end pt-1">
                      <button
                        type="button"
                        title="Scan check-in for this session"
                        className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/scan?sessionId=${session.vibe_sessionid}`)
                        }}
                      >
                        <ScanLine className="size-3.5" /> Scan
                      </button>
                    </div>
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
                  {enabledColumns.has('title') && <TableHead className="px-4">Session Title</TableHead>}
                  {enabledColumns.has('event') && <TableHead className="px-4">Event</TableHead>}
                  {enabledColumns.has('start_time') && <TableHead className="px-4">Start Time</TableHead>}
                  {enabledColumns.has('end_time') && <TableHead className="px-4">End Time</TableHead>}
                  {enabledColumns.has('room') && <TableHead className="px-4">Room</TableHead>}
                  {enabledColumns.has('max_attendees') && <TableHead className="px-4">Max Attendees</TableHead>}
                  <TableHead className="w-12 px-2" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((session) => {
                  const eventName = session._vibe_event_value ? eventNames.get(session._vibe_event_value) ?? session.vibe_eventname ?? '—' : session.vibe_eventname ?? '—'

                  return (
                    <TableRow
                      key={session.vibe_sessionid}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => {
                        if (session._vibe_event_value) {
                          navigate(`/events/${session._vibe_event_value}/sessions/${session.vibe_sessionid}`)
                        }
                      }}
                    >
                      {enabledColumns.has('title') && <TableCell className="px-4 font-medium">{session.vibe_title ?? session.vibe_name ?? 'Untitled Session'}</TableCell>}
                      {enabledColumns.has('event') && <TableCell className="px-4">{eventName}</TableCell>}
                      {enabledColumns.has('start_time') && <TableCell className="px-4">{formatDateTime(session.vibe_start_time)}</TableCell>}
                      {enabledColumns.has('end_time') && <TableCell className="px-4">{formatDateTime(session.vibe_end_time)}</TableCell>}
                      {enabledColumns.has('room') && <TableCell className="px-4">{session.vibe_roomname ?? '—'}</TableCell>}
                      {enabledColumns.has('max_attendees') && <TableCell className="px-4">{session.vibe_max_attendees ?? '—'}</TableCell>}
                      <TableCell className="px-2 text-right">
                        <button
                          type="button"
                          title="Scan check-in"
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                          onClick={(e) => { e.stopPropagation(); navigate(`/scan?sessionId=${session.vibe_sessionid}`) }}
                        >
                          <ScanLine className="size-4" />
                        </button>
                      </TableCell>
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
