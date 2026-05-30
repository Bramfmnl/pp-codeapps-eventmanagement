import { Calendar, Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { EventCard } from '@/components/events/EventCard'
import { EventFilters, type EventFilterValues } from '@/components/events/EventFilters'
import { EventForm, type EventFormData } from '@/components/events/EventForm'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageTransition } from '@/components/shared/PageTransition'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { useEvents } from '@/hooks/useEvents'
import type { Vibe_eventsBase } from '@/generated/models/Vibe_eventsModel'
import { categoryValues, localInputToUtc } from '@/lib/utils'
import { uploadEventImage } from '@/lib/imageService'

export function EventsList() {
  const { events, isLoading, create } = useEvents()
  const [filters, setFilters] = useState<EventFilterValues>({ search: '', category: 'all' })
  const [createOpen, setCreateOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const filtered = useMemo(() => {
    return events.filter((event) => {
      const matchesSearch = !filters.search || (event.vibe_name ?? '').toLowerCase().includes(filters.search.toLowerCase())
      const matchesCategory =
        filters.category === 'all' ||
        (event.vibe_category !== undefined && Number(event.vibe_category) === categoryValues[filters.category])

      return matchesSearch && matchesCategory
    })
  }, [events, filters])

  const handleCreate = async (data: EventFormData) => {
    setSaving(true)
    try {
      const { vibe_venue, imageFile, ...eventData } = data
      const payload: Record<string, unknown> = { ...eventData }

      // Convert local datetime strings to UTC ISO for Dataverse
      if (payload.vibe_start_date) payload.vibe_start_date = localInputToUtc(payload.vibe_start_date as string)
      if (payload.vibe_end_date) payload.vibe_end_date = localInputToUtc(payload.vibe_end_date as string)

      // Strip empty strings — Dataverse rejects them for some field types
      for (const key of Object.keys(payload)) {
        if (payload[key] === '' || payload[key] === undefined) delete payload[key]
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

      // Upload image after record is created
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
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Events</h1>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="mr-2 size-4" /> New Event
          </Button>
        </div>

        <EventFilters filters={filters} onChange={setFilters} />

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
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((event) => (
              <EventCard key={event.vibe_eventid} event={event} />
            ))}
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
