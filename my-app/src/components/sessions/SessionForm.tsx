import { useState } from 'react'
import type { FormEvent } from 'react'
import { UserPlus } from 'lucide-react'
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
import { Textarea } from '@/components/ui/textarea'
import { Vibe_sessionsService } from '@/generated'
import { useContacts } from '@/hooks/useContacts'
import { useRooms } from '@/hooks/useRooms'
import { utcToLocalInput } from '@/lib/utils'

export interface SessionFormData {
  vibe_name: string
  vibe_title?: string
  vibe_description?: string
  vibe_start_time?: string
  vibe_end_time?: string
  vibe_max_attendees?: number
  vibe_speaker?: string
  vibe_room?: string
}

interface SessionFormProps {
  eventStartDate?: string
  eventEndDate?: string
  venueId?: string
  onSubmit: (data: SessionFormData) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
}

export function SessionForm({ eventStartDate, eventEndDate, venueId, onSubmit, onCancel, isLoading }: SessionFormProps) {
  const { contacts, create: createContact } = useContacts()
  const { rooms } = useRooms(venueId)

  // Convert UTC event bounds to local datetime-local format for min/max attributes
  const minTime = eventStartDate ? utcToLocalInput(eventStartDate) : undefined
  const maxTime = eventEndDate ? utcToLocalInput(eventEndDate) : undefined

  const [form, setForm] = useState<SessionFormData>({
    vibe_name: '',
    vibe_start_time: minTime ?? '',
  })
  const [timeError, setTimeError] = useState<string | null>(null)
  const [overlapError, setOverlapError] = useState<string | null>(null)

  const [newContactOpen, setNewContactOpen] = useState(false)
  const [newContact, setNewContact] = useState({ firstname: '', lastname: '', emailaddress1: '', telephone1: '' })
  const [savingContact, setSavingContact] = useState(false)

  const handleStartChange = (value: string) => {
    setForm((prev) => {
      // Auto-set end time to +1 hour if end is empty
      let newEnd = prev.vibe_end_time
      if (!newEnd && value) {
        const [datePart, timePart] = value.split('T')
        const [y, m, d] = datePart.split('-').map(Number)
        const [h, min] = timePart.split(':').map(Number)
        const endDate = new Date(y, m - 1, d, h + 1, min)
        const pad = (n: number) => String(n).padStart(2, '0')
        newEnd = `${endDate.getFullYear()}-${pad(endDate.getMonth() + 1)}-${pad(endDate.getDate())}T${pad(endDate.getHours())}:${pad(endDate.getMinutes())}`
        // Clamp to event end if needed
        if (maxTime && newEnd > maxTime) newEnd = maxTime
      }
      return { ...prev, vibe_start_time: value, vibe_end_time: newEnd }
    })
    if (form.vibe_end_time && value > form.vibe_end_time) {
      setTimeError('End must be after start')
    } else {
      setTimeError(null)
    }
  }

  const handleEndChange = (value: string) => {
    setForm((prev) => ({ ...prev, vibe_end_time: value }))
    if (form.vibe_start_time && value < form.vibe_start_time) {
      setTimeError('End must be after start')
    } else {
      setTimeError(null)
    }
  }

  const handleSaveContact = async () => {
    if (!newContact.lastname.trim()) return
    setSavingContact(true)
    try {
      const result = await createContact({
        lastname: newContact.lastname,
        firstname: newContact.firstname || undefined,
        emailaddress1: newContact.emailaddress1 || undefined,
        telephone1: newContact.telephone1 || undefined,
      } as Parameters<typeof createContact>[0])
      if (result.success && result.data?.contactid) {
        setForm((prev) => ({ ...prev, vibe_speaker: result.data!.contactid }))
        setNewContactOpen(false)
        setNewContact({ firstname: '', lastname: '', emailaddress1: '', telephone1: '' })
      }
    } finally {
      setSavingContact(false)
    }
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (timeError) return
    setOverlapError(null)

    // Double-booking check if a room and times are set
    const roomId = form.vibe_room
    if (roomId && form.vibe_start_time && form.vibe_end_time) {
      {
        try {
          const existingResult = await Vibe_sessionsService.getAll({
            filter: `_vibe_room_value eq '${roomId}'`,
          })
          if (existingResult.success && existingResult.data) {
            const newStart = new Date(form.vibe_start_time).getTime()
            const newEnd = new Date(form.vibe_end_time).getTime()
            const conflict = existingResult.data.find((s) => {
              if (!s.vibe_start_time || !s.vibe_end_time) return false
              return newStart < new Date(s.vibe_end_time).getTime() && newEnd > new Date(s.vibe_start_time).getTime()
            })
            if (conflict) {
              setOverlapError(`Room conflict: "${conflict.vibe_title ?? conflict.vibe_name}" is scheduled at this time.`)
              return
            }
          }
        } catch {
          // Allow submission if check fails (network error)
        }
      }
    }

    await onSubmit(form)
  }

  return (
    <>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="s-name">Session Name *</Label>
          <Input
            id="s-name"
            value={form.vibe_name}
            onChange={(event) => setForm((prev) => ({ ...prev, vibe_name: event.target.value }))}
            required
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="s-title">Title / Topic</Label>
          <Input
            id="s-title"
            value={form.vibe_title ?? ''}
            onChange={(event) => setForm((prev) => ({ ...prev, vibe_title: event.target.value }))}
            placeholder="What is this session about?"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="s-start">Start Time</Label>
            <Input
              id="s-start"
              type="datetime-local"
              value={form.vibe_start_time?.slice(0, 16) ?? ''}
              min={minTime}
              max={maxTime}
              onChange={(event) => handleStartChange(event.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="s-end">End Time</Label>
            <Input
              id="s-end"
              type="datetime-local"
              value={form.vibe_end_time?.slice(0, 16) ?? ''}
              min={form.vibe_start_time?.slice(0, 16) ?? minTime}
              max={maxTime}
              onChange={(event) => handleEndChange(event.target.value)}
            />
            {timeError && <p className="text-xs text-destructive">{timeError}</p>}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="s-max">Max Attendees</Label>
            <Input
              id="s-max"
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
            <Label>Room</Label>
            {!venueId ? (
              <p className="text-xs text-muted-foreground py-2">Set a venue on the event to assign a room.</p>
            ) : rooms.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">No rooms in this venue yet. Add rooms in the venue page.</p>
            ) : (
              <Select
                value={form.vibe_room ?? '__none__'}
                onValueChange={(value) => {
                  setOverlapError(null)
                  setForm((prev) => ({
                    ...prev,
                    vibe_room: value === '__none__' ? undefined : value,
                  }))
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select room" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— No room —</SelectItem>
                  {rooms.map((room) => (
                    <SelectItem key={room.vibe_roomid} value={room.vibe_roomid}>
                      {room.vibe_name}
                      {room.vibe_floor ? ` · Floor ${room.vibe_floor}` : ''}
                      {room.vibe_capacity ? ` (cap. ${room.vibe_capacity})` : ''}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {overlapError && <p className="text-xs text-destructive">{overlapError}</p>}
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <Label>Speaker</Label>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-auto py-0 text-xs"
              onClick={() => setNewContactOpen(true)}
            >
              <UserPlus className="mr-1 size-3" /> New Contact
            </Button>
          </div>
          <Select
            value={form.vibe_speaker ?? '__none__'}
            onValueChange={(value) =>
              setForm((prev) => ({
                ...prev,
                vibe_speaker: value === '__none__' ? undefined : value,
              }))
            }
          >
            <SelectTrigger>
              <SelectValue placeholder="Select speaker" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__none__">— No speaker —</SelectItem>
              {contacts.map((contact) => (
                <SelectItem key={contact.contactid} value={contact.contactid}>
                  {contact.fullname ?? `${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="s-desc">Description</Label>
          <Textarea
            id="s-desc"
            value={form.vibe_description ?? ''}
            onChange={(event) => setForm((prev) => ({ ...prev, vibe_description: event.target.value }))}
            placeholder="What will attendees learn?"
            rows={3}
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" disabled={(isLoading ?? false) || !!timeError}>
            {isLoading ? 'Saving…' : 'Add Session'}
          </Button>
        </div>
      </form>

      <Dialog open={newContactOpen} onOpenChange={setNewContactOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>New Contact</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="nc-last">Last Name *</Label>
              <Input
                id="nc-last"
                value={newContact.lastname}
                onChange={(e) => setNewContact((p) => ({ ...p, lastname: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nc-first">First Name</Label>
              <Input
                id="nc-first"
                value={newContact.firstname}
                onChange={(e) => setNewContact((p) => ({ ...p, firstname: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nc-email">Email</Label>
              <Input
                id="nc-email"
                type="email"
                value={newContact.emailaddress1}
                onChange={(e) => setNewContact((p) => ({ ...p, emailaddress1: e.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="nc-phone">Phone</Label>
              <Input
                id="nc-phone"
                value={newContact.telephone1}
                onChange={(e) => setNewContact((p) => ({ ...p, telephone1: e.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setNewContactOpen(false)}>
                Cancel
              </Button>
              <Button
                disabled={!newContact.lastname.trim() || savingContact}
                onClick={handleSaveContact}
              >
                {savingContact ? 'Saving…' : 'Create Contact'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
