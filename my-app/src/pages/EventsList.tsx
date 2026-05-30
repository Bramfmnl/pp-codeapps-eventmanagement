import { Calendar, Plus, ScanLine } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import { EventCard } from '@/components/events/EventCard'
import { EventFilters, type EventFilterValues } from '@/components/events/EventFilters'
import { EventForm, type EventFormData } from '@/components/events/EventForm'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageTransition } from '@/components/shared/PageTransition'
import { ViewToolbar } from '@/components/shared/ViewToolbar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { Vibe_eventsBase } from '@/generated/models/Vibe_eventsModel'
import { useEvents } from '@/hooks/useEvents'
import { useViewConfig } from '@/hooks/useViewConfig'
import { categoryLabels, categoryValues, formatDate, localInputToUtc } from '@/lib/utils'
import { uploadEventImage } from '@/lib/imageService'

const availableColumns = [
  { key: 'name', label: 'Name' },
  { key: 'category', label: 'Category' },
  { key: 'start_date', label: 'Start Date' },
  { key: 'end_date', label: 'End Date' },
  { key: 'venue', label: 'Venue' },
  { key: 'max_attendees', label: 'Max Attendees' },
]

export function EventsList() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { events, isLoading, create } = useEvents()
  const [filters, setFilters] = useState<EventFilterValues>({ search: '', category: 'all' })
  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const { mode, columns, handleModeChange, handleColumnsChange } = useViewConfig('events', 'grid', availableColumns)

  const upcomingOnly = searchParams.get('scope') === 'upcoming'

  const filtered = useMemo(() => {
    const now = new Date()

    return events.filter((event) => {
      const matchesSearch = !filters.search || (event.vibe_name ?? '').toLowerCase().includes(filters.search.toLowerCase())
      const matchesCategory =
        filters.category === 'all' ||
        (event.vibe_category !== undefined && Number(event.vibe_category) === categoryValues[filters.category])
      const matchesUpcoming = !upcomingOnly || (!!event.vibe_start_date && new Date(event.vibe_start_date) >= now)

      return matchesSearch && matchesCategory && matchesUpcoming
    })
  }, [events, filters, upcomingOnly])

  const enabledColumns = new Set(columns.filter((column) => column.enabled).map((column) => column.key))

  const handleCreate = async (data: EventFormData) => {
    setSaving(true)
    try {
      const { vibe_venue, imageFile, ...eventData } = data
      const payload: Record<string, unknown> = { ...eventData }

      if (payload.vibe_start_date) payload.vibe_start_date = localInputToUtc(payload.vibe_start_date as string)
      if (payload.vibe_end_date) payload.vibe_end_date = localInputToUtc(payload.vibe_end_date as string)

      for (const key of Object.keys(payload)) {
        if (payload[key] == null || payload[key] === '') delete payload[key]
      }

      if (vibe_venue) payload['vibe_Venue@odata.bind'] = `/vibe_venues(${vibe_venue})`

      const result = await create(payload as unknown as Omit<Vibe_eventsBase, 'vibe_eventid'>)

      if (!result.success) {
        const message = typeof result.error === 'string'
          ? result.error
          : result.error instanceof Error
            ? result.error.message
            : typeof result.error === 'object' && result.error !== null
              ? JSON.stringify(result.error)
              : 'Failed to create event'
        throw new Error(message)
      }

      const newId = (result.data as { vibe_eventid?: string } | undefined)?.vibe_eventid
      if (imageFile && newId) {
        try {
          await uploadEventImage(newId, imageFile)
        } catch {
          toast.warning('Event created but image upload failed')
        }
      }

      toast.success('Event created!')
      setCreateOpen(false)
    } catch (caughtError) {
      toast.error(caughtError instanceof Error ? caughtError.message : 'Failed to create event')
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold">Events</h1>
          <div className="flex flex-wrap items-center gap-2">
            <ViewToolbar
              entityKey="events"
              mode={mode}
              onModeChange={handleModeChange}
              columns={columns}
              onColumnsChange={(nextColumns) => handleColumnsChange(nextColumns.filter((column) => column.enabled).map((column) => column.key))}
            />
            <Button onClick={() => setCreateOpen(true)}>
              <Plus className="mr-2 size-4" /> New Event
            </Button>
          </div>
        </div>

        <EventFilters filters={filters} onChange={setFilters} />

        {upcomingOnly && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-muted/30 px-4 py-3 text-sm">
            <p className="text-muted-foreground">Showing upcoming events only.</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                const next = new URLSearchParams(searchParams)
                next.delete('scope')
                setSearchParams(next)
              }}
            >
              Clear filter
            </Button>
          </div>
        )}

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((index) => (
              <Skeleton key={index} className="h-52" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Calendar className="size-10" />}
            title="No events found"
            description="Try adjusting your search or filters."
          />
        ) : mode === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((event) => (
              <EventCard key={event.vibe_eventid} event={event} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  {enabledColumns.has('name') && <TableHead className="px-4">Name</TableHead>}
                  {enabledColumns.has('category') && <TableHead className="px-4">Category</TableHead>}
                  {enabledColumns.has('start_date') && <TableHead className="px-4">Start Date</TableHead>}
                  {enabledColumns.has('end_date') && <TableHead className="px-4">End Date</TableHead>}
                  {enabledColumns.has('venue') && <TableHead className="px-4">Venue</TableHead>}
                  {enabledColumns.has('max_attendees') && <TableHead className="px-4">Max Attendees</TableHead>}
                  <TableHead className="w-12 px-2" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((event) => (
                  <TableRow
                    key={event.vibe_eventid}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => navigate(`/events/${event.vibe_eventid}`)}
                  >
                    {enabledColumns.has('name') && <TableCell className="px-4 font-medium">{event.vibe_name ?? 'Unnamed Event'}</TableCell>}
                    {enabledColumns.has('category') && <TableCell className="px-4">{event.vibe_category !== undefined ? categoryLabels[Number(event.vibe_category)] ?? '—' : '—'}</TableCell>}
                    {enabledColumns.has('start_date') && <TableCell className="px-4">{formatDate(event.vibe_start_date)}</TableCell>}
                    {enabledColumns.has('end_date') && <TableCell className="px-4">{formatDate(event.vibe_end_date)}</TableCell>}
                    {enabledColumns.has('venue') && <TableCell className="px-4">{event.vibe_venuename ?? '—'}</TableCell>}
                    {enabledColumns.has('max_attendees') && <TableCell className="px-4">{event.vibe_max_attendees ?? '—'}</TableCell>}
                    <TableCell className="px-2 text-right">
                      <button
                        type="button"
                        title="Scan check-in"
                        className="rounded-md p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground"
                        onClick={(e) => { e.stopPropagation(); navigate(`/scan?eventId=${event.vibe_eventid}`) }}
                      >
                        <ScanLine className="size-4" />
                      </button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New Event</DialogTitle>
          </DialogHeader>
          <EventForm onSubmit={handleCreate} onCancel={() => setCreateOpen(false)} isLoading={saving} />
        </DialogContent>
      </Dialog>
    </PageTransition>
  )
}
