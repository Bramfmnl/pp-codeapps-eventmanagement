import { ArrowLeft, CheckCircle2, Clock, MapPin, Pencil, Plus, ScanLine, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageTransition } from '@/components/shared/PageTransition'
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
import { Skeleton } from '@/components/ui/skeleton'
import { Textarea } from '@/components/ui/textarea'
import type { Vibe_sessionattendancesBase } from '@/generated/models/Vibe_sessionattendancesModel'
import type { Vibe_sessionsBase } from '@/generated/models/Vibe_sessionsModel'
import { useContacts } from '@/hooks/useContacts'
import { useRegistrations } from '@/hooks/useRegistrations'
import { useRooms } from '@/hooks/useRooms'
import { useSessionAttendance } from '@/hooks/useSessionAttendance'
import { useSession } from '@/hooks/useSessions'
import { formatDateTime, formatTime, localInputToUtc, utcToLocalInput } from '@/lib/utils'

interface SessionFormState {
  vibe_name: string
  vibe_title: string
  vibe_description: string
  vibe_start_time: string
  vibe_end_time: string
  vibe_max_attendees: string
  vibe_room: string
  vibe_speaker: string
}

const emptyForm = (): SessionFormState => ({
  vibe_name: '',
  vibe_title: '',
  vibe_description: '',
  vibe_start_time: '',
  vibe_end_time: '',
  vibe_max_attendees: '',
  vibe_room: '__none__',
  vibe_speaker: '__none__',
})

export function SessionDetail() {
  const { id, sessionId } = useParams<{ id: string; sessionId: string }>()
  const navigate = useNavigate()
  const { session, isLoading, update: updateSession } = useSession(sessionId)
  const { attendances, create: createAttendance, remove: removeAttendance, checkIn } = useSessionAttendance(sessionId)
  const { registrations } = useRegistrations(id)
  const { contacts } = useContacts()
  const { rooms } = useRooms()

  const [addAttendeeOpen, setAddAttendeeOpen] = useState(false)
  const [attendeeSearch, setAttendeeSearch] = useState('')
  const [savingAttendance, setSavingAttendance] = useState(false)
  const [editOpen, setEditOpen] = useState(false)
  const [savingSession, setSavingSession] = useState(false)
  const [form, setForm] = useState<SessionFormState>(emptyForm())

  const getContactName = (contactId: string | undefined): string => {
    if (!contactId) return 'Unknown'
    const contact = contacts.find((item) => item.contactid === contactId)
    if (!contact) return 'Unknown'
    return (contact.fullname ?? `${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim()) || 'Unknown'
  }

  const openEdit = () => {
    if (!session) return

    setForm({
      vibe_name: session.vibe_name ?? '',
      vibe_title: session.vibe_title ?? '',
      vibe_description: session.vibe_description ?? '',
      vibe_start_time: utcToLocalInput(session.vibe_start_time),
      vibe_end_time: utcToLocalInput(session.vibe_end_time),
      vibe_max_attendees: session.vibe_max_attendees ? String(session.vibe_max_attendees) : '',
      vibe_room: session._vibe_room_value ?? '__none__',
      vibe_speaker: session._vibe_speaker_value ?? '__none__',
    })
    setEditOpen(true)
  }

  const handleSaveSession = async () => {
    if (!form.vibe_name.trim()) {
      toast.error('Session name is required')
      return
    }

    setSavingSession(true)
    try {
      const payload: Partial<Omit<Vibe_sessionsBase, 'vibe_sessionid'>> & {
        'vibe_room@odata.bind'?: string | null
        'vibe_speaker@odata.bind'?: string | null
      } = {
        vibe_name: form.vibe_name.trim(),
        vibe_title: form.vibe_title.trim() || undefined,
        vibe_description: form.vibe_description.trim() || undefined,
        vibe_start_time: localInputToUtc(form.vibe_start_time),
        vibe_end_time: localInputToUtc(form.vibe_end_time),
        vibe_max_attendees: form.vibe_max_attendees ? Number(form.vibe_max_attendees) : undefined,
        'vibe_room@odata.bind': form.vibe_room !== '__none__' ? `/vibe_rooms(${form.vibe_room})` : null,
        'vibe_speaker@odata.bind': form.vibe_speaker !== '__none__' ? `/contacts(${form.vibe_speaker})` : null,
      }

      const result = await updateSession(payload as unknown as Partial<Omit<Vibe_sessionsBase, 'vibe_sessionid'>>)
      if (!result.success) {
        const errMsg =
          typeof result.error === 'string'
            ? result.error
            : result.error instanceof Error
              ? result.error.message
              : 'Update failed'
        throw new Error(errMsg)
      }

      toast.success('Session updated')
      setEditOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update session')
    } finally {
      setSavingSession(false)
    }
  }

  const alreadyAddedIds = new Set(
    attendances
      .map((attendance) => attendance._vibe_contact_value)
      .filter((contactId): contactId is string => Boolean(contactId)),
  )

  const availableAttendees = registrations
    .filter((registration) => registration._vibe_contact_value && !alreadyAddedIds.has(registration._vibe_contact_value))
    .filter((registration) => {
      if (!attendeeSearch) return true
      const name = getContactName(registration._vibe_contact_value)
      return name.toLowerCase().includes(attendeeSearch.toLowerCase())
    })

  const handleAddAttendee = async (contactId: string, contactName: string) => {
    if (!sessionId) return
    setSavingAttendance(true)
    try {
      const result = await createAttendance({
        vibe_name: `Attendance - ${contactName}`,
        'vibe_session@odata.bind': `/vibe_sessions(${sessionId})`,
        'vibe_contact@odata.bind': `/contacts(${contactId})`,
      } as unknown as Omit<Vibe_sessionattendancesBase, 'vibe_sessionattendanceid'>)

      if (!result.success) {
        const errMsg =
          typeof result.error === 'string'
            ? result.error
            : result.error instanceof Error
              ? result.error.message
              : JSON.stringify(result.error)
        throw new Error(errMsg || 'Failed to add attendee')
      }
      toast.success('Attendee added!')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to add attendee')
    } finally {
      setSavingAttendance(false)
    }
  }

  const handleCheckIn = async (attendanceId: string) => {
    try {
      const result = await checkIn(attendanceId)
      if (!result.success) {
        const errMsg =
          typeof result.error === 'string'
            ? result.error
            : result.error instanceof Error
              ? result.error.message
              : 'Check-in failed'
        throw new Error(errMsg)
      }
      toast.success('Checked in!')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Check-in failed')
    }
  }

  const handleRemoveAttendance = async (attendanceId: string) => {
    if (!window.confirm('Remove this attendee from the session?')) return
    try {
      await removeAttendance(attendanceId)
      toast.success('Attendee removed')
    } catch {
      toast.error('Failed to remove attendee')
    }
  }

  const checkedInCount = attendances.filter((attendance) => attendance.vibe_checked_in_on).length

  if (isLoading) {
    return <PageTransition><Skeleton className="h-96" /></PageTransition>
  }

  if (!session) {
    return <PageTransition><p className="text-muted-foreground">Session not found.</p></PageTransition>
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              if (id) {
                navigate(`/events/${id}`)
                return
              }
              navigate(-1)
            }}
          >
            <ArrowLeft className="size-4" />
          </Button>
          <div className="flex flex-1 items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold">{session.vibe_title ?? session.vibe_name}</h1>
              {session.vibe_title && session.vibe_name && (
                <p className="text-sm text-muted-foreground">{session.vibe_name}</p>
              )}
              {session.vibe_eventname && <p className="text-muted-foreground">{session.vibe_eventname}</p>}
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate(`/scan?sessionId=${sessionId}`)}>
                <ScanLine className="mr-2 size-4" /> Scan
              </Button>
              <Button variant="outline" size="sm" onClick={openEdit}>
                <Pencil className="mr-2 size-4" /> Edit
              </Button>
            </div>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <div className="rounded-lg border p-4">
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Clock className="size-4" /> Time</p>
            <p className="mt-2 font-medium">{formatTime(session.vibe_start_time)} – {formatTime(session.vibe_end_time)}</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><MapPin className="size-4" /> Room</p>
            <p className="mt-2 font-medium">{session.vibe_roomname ?? 'Room TBD'}</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Users className="size-4" /> Capacity</p>
            <p className="mt-2 font-medium">{session.vibe_max_attendees ?? 'Open'}</p>
          </div>
          <div className="rounded-lg border p-4">
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="size-4" /> Check-ins</p>
            <p className="mt-2 font-medium">{checkedInCount}/{attendances.length}</p>
          </div>
        </div>

        {session.vibe_speakername && (
          <p className="text-sm text-muted-foreground">🎤 Speaker: <span className="font-medium text-foreground">{session.vibe_speakername}</span></p>
        )}
        {session.vibe_description && <p className="text-muted-foreground">{session.vibe_description}</p>}

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">
              Attendees ({attendances.length}{session.vibe_max_attendees ? `/${session.vibe_max_attendees}` : ''})
            </h2>
            {registrations.length > 0 && (
              <Button size="sm" onClick={() => setAddAttendeeOpen(true)}>
                <Plus className="mr-1.5 size-3.5" /> Add Attendee
              </Button>
            )}
          </div>

          {attendances.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-center">
              <p className="font-medium">No attendees yet</p>
              <p className="text-sm text-muted-foreground">Add attendees from the event's registered contacts.</p>
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-left">
                  <tr>
                    <th className="px-4 py-3 font-medium">Attendee</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Checked In</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {attendances.map((attendance) => (
                    <tr key={attendance.vibe_sessionattendanceid} className="border-t">
                      <td className="px-4 py-3 font-medium">{getContactName(attendance._vibe_contact_value)}</td>
                      <td className="px-4 py-3">
                        {attendance.vibe_checked_in_on ? (
                          <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                            <CheckCircle2 className="size-3.5" /> Checked in
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Attending</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {attendance.vibe_checked_in_on ? formatDateTime(attendance.vibe_checked_in_on) : '—'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          {!attendance.vibe_checked_in_on && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCheckIn(attendance.vibe_sessionattendanceid)}
                            >
                              <CheckCircle2 className="mr-1.5 size-3.5" /> Check In
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={() => handleRemoveAttendance(attendance.vibe_sessionattendanceid)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Session</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="session-name">Session Name *</Label>
              <Input
                id="session-name"
                value={form.vibe_name}
                onChange={(event) => setForm((prev) => ({ ...prev, vibe_name: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="session-title">Title / Topic</Label>
              <Input
                id="session-title"
                value={form.vibe_title}
                onChange={(event) => setForm((prev) => ({ ...prev, vibe_title: event.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="session-start">Start Time</Label>
                <Input
                  id="session-start"
                  type="datetime-local"
                  value={form.vibe_start_time}
                  onChange={(event) => setForm((prev) => ({ ...prev, vibe_start_time: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="session-end">End Time</Label>
                <Input
                  id="session-end"
                  type="datetime-local"
                  value={form.vibe_end_time}
                  min={form.vibe_start_time || undefined}
                  onChange={(event) => setForm((prev) => ({ ...prev, vibe_end_time: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="session-max">Max Attendees</Label>
                <Input
                  id="session-max"
                  type="number"
                  min={1}
                  value={form.vibe_max_attendees}
                  onChange={(event) => setForm((prev) => ({ ...prev, vibe_max_attendees: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Room</Label>
                <Select value={form.vibe_room} onValueChange={(value) => setForm((prev) => ({ ...prev, vibe_room: value }))}>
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
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Speaker</Label>
              <Select value={form.vibe_speaker} onValueChange={(value) => setForm((prev) => ({ ...prev, vibe_speaker: value }))}>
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
              <Label htmlFor="session-description">Description</Label>
              <Textarea
                id="session-description"
                rows={4}
                value={form.vibe_description}
                onChange={(event) => setForm((prev) => ({ ...prev, vibe_description: event.target.value }))}
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button disabled={!form.vibe_name.trim() || savingSession} onClick={handleSaveSession}>
                {savingSession ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={addAttendeeOpen} onOpenChange={setAddAttendeeOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Attendee</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Search registered contacts…"
              value={attendeeSearch}
              onChange={(event) => setAttendeeSearch(event.target.value)}
            />
            <div className="max-h-72 space-y-1 overflow-y-auto">
              {availableAttendees.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  {attendeeSearch
                    ? 'No contacts match your search.'
                    : registrations.length === 0
                      ? 'No contacts are registered for this event yet.'
                      : 'All registered contacts have been added.'}
                </p>
              ) : (
                availableAttendees.slice(0, 50).map((registration) => (
                  <button
                    key={registration._vibe_contact_value}
                    type="button"
                    disabled={savingAttendance}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent disabled:opacity-50"
                    onClick={() => {
                      if (registration._vibe_contact_value) {
                        const name = getContactName(registration._vibe_contact_value)
                        void handleAddAttendee(registration._vibe_contact_value, name)
                      }
                    }}
                  >
                    <span className="font-medium">{getContactName(registration._vibe_contact_value)}</span>
                    <Plus className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageTransition>
  )
}
