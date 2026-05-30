import { useState } from 'react'
import type { FormEvent } from 'react'
import { PlusCircle, Upload } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import type { Vibe_eventsBase } from '@/generated/models/Vibe_eventsModel'
import type { Vibe_venuesBase } from '@/generated/models/Vibe_venuesModel'
import { useVenues } from '@/hooks/useVenues'
import { categoryValues, utcToLocalInput } from '@/lib/utils'

export type EventFormData = Pick<
  Vibe_eventsBase,
  | 'vibe_name'
  | 'vibe_description'
  | 'vibe_start_date'
  | 'vibe_end_date'
  | 'vibe_max_attendees'
  | 'vibe_category'
> & {
  vibe_venue?: string
  imageFile?: File
}

interface EventFormProps {
  defaultValues?: Partial<EventFormData>
  onSubmit: (data: EventFormData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

function pad(n: number) {
  return String(n).padStart(2, '0')
}

function toLocalInput(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function todayAt(hour: number): string {
  const date = new Date()
  date.setHours(hour, 0, 0, 0)
  return toLocalInput(date)
}

function sameDayAt(dateStr: string, hour: number): string {
  const date = new Date(dateStr)
  if (Number.isNaN(date.getTime())) {
    return ''
  }
  date.setHours(hour, 0, 0, 0)
  return toLocalInput(date)
}

export function EventForm({ defaultValues, onSubmit, onCancel, isLoading }: EventFormProps) {
  const { venues, create: createVenue } = useVenues()
  const [venueDialogOpen, setVenueDialogOpen] = useState(false)
  const [newVenueName, setNewVenueName] = useState('')
  const [newVenueCity, setNewVenueCity] = useState('')
  const [savingVenue, setSavingVenue] = useState(false)
  const [dateError, setDateError] = useState<string | null>(null)

  const initialStart = defaultValues?.vibe_start_date
    ? utcToLocalInput(defaultValues.vibe_start_date)
    : todayAt(9)

  const initialEnd = defaultValues?.vibe_end_date
    ? utcToLocalInput(defaultValues.vibe_end_date)
    : sameDayAt(initialStart, 17)

  const [form, setForm] = useState<EventFormData>({
    vibe_name: defaultValues?.vibe_name ?? '',
    vibe_description: defaultValues?.vibe_description ?? '',
    vibe_start_date: initialStart,
    vibe_end_date: initialEnd,
    vibe_max_attendees: defaultValues?.vibe_max_attendees ?? undefined,
    vibe_category: defaultValues?.vibe_category ?? undefined,
    vibe_venue: defaultValues?.vibe_venue ?? undefined,
  })

  const handleStartChange = (value: string) => {
    setForm((prev) => {
      if (!value) {
        return { ...prev, vibe_start_date: value }
      }

      const newEnd =
        !prev.vibe_end_date || prev.vibe_end_date <= value ? sameDayAt(value, 17) : prev.vibe_end_date

      return { ...prev, vibe_start_date: value, vibe_end_date: newEnd }
    })
    setDateError(null)
  }

  const handleEndChange = (value: string) => {
    setForm((prev) => ({ ...prev, vibe_end_date: value }))
    if (form.vibe_start_date && value < form.vibe_start_date) {
      setDateError('End date must be after start date')
    } else {
      setDateError(null)
    }
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (form.vibe_start_date && form.vibe_end_date && form.vibe_end_date < form.vibe_start_date) {
      setDateError('End date must be after start date')
      return
    }
    await onSubmit(form)
  }

  const handleCreateVenue = async () => {
    if (!newVenueName.trim()) {
      return
    }

    setSavingVenue(true)
    try {
      const result = await createVenue({
        vibe_name: newVenueName.trim(),
        vibe_city: newVenueCity.trim() || undefined,
      } as Omit<Vibe_venuesBase, 'vibe_venueid'>)

      if (!result.success) {
        throw new Error('Failed to create venue')
      }

      const venueId = (result.data as { vibe_venueid?: string } | undefined)?.vibe_venueid
      if (venueId) {
        setForm((prev) => ({ ...prev, vibe_venue: venueId }))
      }

      setVenueDialogOpen(false)
      setNewVenueName('')
      setNewVenueCity('')
      toast.success('Venue created!')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create venue')
    } finally {
      setSavingVenue(false)
    }
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="ev-name">Event Name *</Label>
          <Input
            id="ev-name"
            value={form.vibe_name ?? ''}
            onChange={(event) => setForm((prev) => ({ ...prev, vibe_name: event.target.value }))}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ev-desc">Description</Label>
          <Input
            id="ev-desc"
            value={form.vibe_description ?? ''}
            onChange={(event) => setForm((prev) => ({ ...prev, vibe_description: event.target.value }))}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="ev-start">Start Date</Label>
            <Input
              id="ev-start"
              type="datetime-local"
              value={form.vibe_start_date?.slice(0, 16) ?? ''}
              onChange={(event) => handleStartChange(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="ev-end">End Date</Label>
            <Input
              id="ev-end"
              type="datetime-local"
              value={form.vibe_end_date?.slice(0, 16) ?? ''}
              min={form.vibe_start_date?.slice(0, 16)}
              onChange={(event) => handleEndChange(event.target.value)}
            />
            {dateError && <p className="text-xs text-destructive">{dateError}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="ev-max">Max Attendees</Label>
            <Input
              id="ev-max"
              type="number"
              min={1}
              value={form.vibe_max_attendees ?? ''}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  vibe_max_attendees: event.target.value ? Number(event.target.value) : undefined,
                }))
              }
            />
          </div>
          <div className="space-y-1.5">
            <Label>Category</Label>
            <Select
              value={form.vibe_category !== undefined ? String(form.vibe_category) : ''}
              onValueChange={(value) =>
                setForm((prev) => ({
                  ...prev,
                  vibe_category: Number(value) as Vibe_eventsBase['vibe_category'],
                }))
              }
            >
              <SelectTrigger>
                <SelectValue placeholder="Select category" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(categoryValues).map(([label, value]) => (
                  <SelectItem key={value} value={String(value)}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Venue</Label>
          <div className="flex gap-2">
            <Select
              value={form.vibe_venue ?? '__none__'}
              onValueChange={(value) =>
                setForm((prev) => ({
                  ...prev,
                  vibe_venue: value === '__none__' ? undefined : value,
                }))
              }
            >
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="Select venue" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">— No venue —</SelectItem>
                {venues.map((venue) => (
                  <SelectItem key={venue.vibe_venueid} value={venue.vibe_venueid}>
                    {venue.vibe_name}
                    {venue.vibe_city ? ` — ${venue.vibe_city}` : ''}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              size="icon"
              onClick={() => setVenueDialogOpen(true)}
              title="Create new venue"
            >
              <PlusCircle className="size-4" />
            </Button>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="ev-img">Event Photo</Label>
          <label
            htmlFor="ev-img"
            className="flex cursor-pointer items-center gap-2 overflow-hidden rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
          >
            <Upload className="size-4 shrink-0 text-muted-foreground" />
            <span className="truncate text-muted-foreground">
              {form.imageFile ? form.imageFile.name : 'Upload an image…'}
            </span>
            <Input
              id="ev-img"
              type="file"
              accept="image/*"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0]
                setForm((prev) => ({ ...prev, imageFile: file ?? undefined }))
              }}
            />
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={(isLoading ?? false) || !!dateError}>
            {isLoading ? 'Saving…' : 'Save'}
          </Button>
        </div>
      </form>

      <Dialog open={venueDialogOpen} onOpenChange={setVenueDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>New Venue</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Venue Name *</Label>
              <Input
                value={newVenueName}
                onChange={(event) => setNewVenueName(event.target.value)}
                placeholder="e.g. Brussels Expo"
              />
            </div>
            <div className="space-y-1.5">
              <Label>City</Label>
              <Input
                value={newVenueCity}
                onChange={(event) => setNewVenueCity(event.target.value)}
                placeholder="e.g. Brussels"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setVenueDialogOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreateVenue} disabled={!newVenueName.trim() || savingVenue}>
                {savingVenue ? 'Creating…' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
