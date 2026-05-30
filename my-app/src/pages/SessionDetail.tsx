import { ArrowLeft, CheckCircle2, Clock, MapPin, Plus, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageTransition } from '@/components/shared/PageTransition'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import type { Vibe_sessionattendancesBase } from '@/generated/models/Vibe_sessionattendancesModel'
import { useContacts } from '@/hooks/useContacts'
import { useRegistrations } from '@/hooks/useRegistrations'
import { useSessionAttendance } from '@/hooks/useSessionAttendance'
import { useSession } from '@/hooks/useSessions'
import { formatDateTime, formatTime } from '@/lib/utils'

export function SessionDetail() {
  const { id, sessionId } = useParams<{ id: string; sessionId: string }>()
  const navigate = useNavigate()
  const { session, isLoading } = useSession(sessionId)
  const { attendances, create: createAttendance, remove: removeAttendance, checkIn } = useSessionAttendance(sessionId)
  const { registrations } = useRegistrations(id)
  const { contacts } = useContacts()

  const [addAttendeeOpen, setAddAttendeeOpen] = useState(false)
  const [attendeeSearch, setAttendeeSearch] = useState('')
  const [savingAttendance, setSavingAttendance] = useState(false)

  const getContactName = (contactId: string | undefined): string => {
    if (!contactId) return 'Unknown'
    const c = contacts.find((contact) => contact.contactid === contactId)
    if (!c) return 'Unknown'
    return (c.fullname ?? `${c.firstname ?? ''} ${c.lastname ?? ''}`.trim()) || 'Unknown'
  }

  const alreadyAddedIds = new Set(
    attendances
      .map((a) => a._vibe_contact_value)
      .filter((cid): cid is string => Boolean(cid)),
  )

  const availableAttendees = registrations
    .filter((reg) => reg._vibe_contact_value && !alreadyAddedIds.has(reg._vibe_contact_value))
    .filter((reg) => {
      if (!attendeeSearch) return true
      const name = getContactName(reg._vibe_contact_value)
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

  const checkedInCount = attendances.filter((a) => a.vibe_checked_in_on).length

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
          <div className="flex-1">
            <h1 className="text-2xl font-bold">{session.vibe_title ?? session.vibe_name}</h1>
            {session.vibe_title && session.vibe_name && (
              <p className="text-sm text-muted-foreground">{session.vibe_name}</p>
            )}
            {session.vibe_eventname && <p className="text-muted-foreground">{session.vibe_eventname}</p>}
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

      <Dialog open={addAttendeeOpen} onOpenChange={setAddAttendeeOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Attendee</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Search registered contacts…"
              value={attendeeSearch}
              onChange={(e) => setAttendeeSearch(e.target.value)}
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
                availableAttendees.slice(0, 50).map((reg) => (
                  <button
                    key={reg._vibe_contact_value}
                    type="button"
                    disabled={savingAttendance}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent disabled:opacity-50"
                    onClick={() => {
                      if (reg._vibe_contact_value) {
                        const name = getContactName(reg._vibe_contact_value)
                        void handleAddAttendee(reg._vibe_contact_value, name)
                      }
                    }}
                  >
                    <span className="font-medium">{getContactName(reg._vibe_contact_value)}</span>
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
