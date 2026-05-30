import { ArrowLeft, Calendar, CheckCircle2, Edit2, MapPin, Plus, QrCode, ScanLine, Trash2, Users } from 'lucide-react'
import { useState, useEffect } from 'react'
import QRCode from 'react-qr-code'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { EventForm } from '@/components/events/EventForm'
import type { EventFormData } from '@/components/events/EventForm'
import { SessionForm } from '@/components/sessions/SessionForm'
import type { SessionFormData } from '@/components/sessions/SessionForm'
import { CategoryBadge } from '@/components/shared/CategoryBadge'
import { PageTransition } from '@/components/shared/PageTransition'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { Vibe_eventsBase } from '@/generated/models/Vibe_eventsModel'
import type { Vibe_registrationsBase } from '@/generated/models/Vibe_registrationsModel'
import type { Vibe_sessionsBase } from '@/generated/models/Vibe_sessionsModel'
import { useContacts } from '@/hooks/useContacts'
import { useEvent, useEvents } from '@/hooks/useEvents'
import { useRegistrations } from '@/hooks/useRegistrations'
import { useSessions } from '@/hooks/useSessions'
import { formatDate, formatDateTime, localInputToUtc } from '@/lib/utils'
import { uploadEventImage, downloadEventImage } from '@/lib/imageService'

export function EventDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { event, isLoading, refetch } = useEvent(id)
  const { remove, update } = useEvents()
  const { sessions, create: createSession } = useSessions(id)
  const { registrations, create: createRegistration, checkIn } = useRegistrations(id)
  const { contacts } = useContacts()

  const [editOpen, setEditOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [sessionDialogOpen, setSessionDialogOpen] = useState(false)
  const [savingSession, setSavingSession] = useState(false)
  const [registerDialogOpen, setRegisterDialogOpen] = useState(false)
  const [registerSearch, setRegisterSearch] = useState('')
  const [savingRegistration, setSavingRegistration] = useState(false)
  const [eventImageUrl, setEventImageUrl] = useState<string | null>(null)
  const [qrRegistration, setQrRegistration] = useState<{ id: string; contactName: string } | null>(null)

  useEffect(() => {
    if (!id) return
    downloadEventImage(id).then((url) => {
      if (url) setEventImageUrl(url)
    }).catch(() => {})
  }, [id])

  const handleDelete = async () => {
    if (!id || !window.confirm('Delete this event? This cannot be undone.')) {
      return
    }

    try {
      await remove(id)
      toast.success('Event deleted')
      navigate('/events')
    } catch {
      toast.error('Failed to delete event')
    }
  }

  const handleEdit = async (data: EventFormData) => {
    if (!id) {
      return
    }

    setSaving(true)
    try {
      const { vibe_venue, imageFile, ...eventData } = data
      const payload: Record<string, unknown> = { ...eventData }

      if (payload.vibe_start_date) payload.vibe_start_date = localInputToUtc(payload.vibe_start_date as string)
      if (payload.vibe_end_date) payload.vibe_end_date = localInputToUtc(payload.vibe_end_date as string)

      for (const key of Object.keys(payload)) {
        if (payload[key] === '' || payload[key] === undefined) delete payload[key]
      }

      if (vibe_venue) payload['vibe_Venue@odata.bind'] = `/vibe_venues(${vibe_venue})`

      const result = await update(id, payload as unknown as Partial<Omit<Vibe_eventsBase, 'vibe_eventid'>>)
      if (!result.success) {
        const message = typeof result.error === 'string'
          ? result.error
          : result.error instanceof Error
            ? result.error.message
            : typeof result.error === 'object' && result.error !== null
              ? JSON.stringify(result.error)
              : 'Update failed'
        throw new Error(message)
      }

      if (imageFile) {
        try {
          await uploadEventImage(id, imageFile)
          setEventImageUrl(null) // force reload of new image
        } catch {
          toast.warning('Event updated but image upload failed')
        }
      }

      toast.success('Event updated!')
      setEditOpen(false)
      await refetch()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update event')
    } finally {
      setSaving(false)
    }
  }

  const handleAddSession = async (data: SessionFormData) => {
    if (!id) {
      return
    }

    setSavingSession(true)
    try {
      const payload: Record<string, unknown> = {
        vibe_name: data.vibe_name,
        'vibe_event@odata.bind': `/vibe_events(${id})`,
      }
      if (data.vibe_title) payload.vibe_title = data.vibe_title
      if (data.vibe_description) payload.vibe_description = data.vibe_description
      if (data.vibe_start_time) payload.vibe_start_time = localInputToUtc(data.vibe_start_time)
      if (data.vibe_end_time) payload.vibe_end_time = localInputToUtc(data.vibe_end_time)
      if (data.vibe_max_attendees) payload.vibe_max_attendees = data.vibe_max_attendees
      if (data.vibe_speaker) payload['vibe_speaker@odata.bind'] = `/contacts(${data.vibe_speaker})`
      if (data.vibe_room) payload['vibe_room@odata.bind'] = `/vibe_rooms(${data.vibe_room})`

      const result = await createSession(payload as Omit<Vibe_sessionsBase, 'vibe_sessionid'>)

      if (!result.success) {
        const errMsg =
          typeof result.error === 'string'
            ? result.error
            : result.error instanceof Error
              ? result.error.message
              : JSON.stringify(result.error)
        throw new Error(errMsg || 'Failed to create session')
      }

      toast.success('Session added!')
      setSessionDialogOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to add session')
    } finally {
      setSavingSession(false)
    }
  }

  const handleRegister = async (contactId: string) => {
    if (!id) {
      return
    }

    setSavingRegistration(true)
    const contact = contacts.find((currentContact) => currentContact.contactid === contactId)
    try {
      const result = await createRegistration({
        vibe_name: `Registration - ${contact?.fullname ?? contact?.firstname ?? 'Contact'}`,
        vibe_registration_date: new Date().toISOString(),
        'vibe_event@odata.bind': `/vibe_events(${id})`,
        'vibe_contact@odata.bind': `/contacts(${contactId})`,
      } as unknown as Omit<Vibe_registrationsBase, 'vibe_registrationid'>)

      if (!result.success) {
        const errMsg =
          typeof result.error === 'string'
            ? result.error
            : result.error instanceof Error
              ? result.error.message
              : JSON.stringify(result.error)
        throw new Error(errMsg || 'Failed to register')
      }

      toast.success(`${contact?.fullname ?? contact?.firstname ?? 'Contact'} registered!`)
      setRegisterSearch('')
      // Keep dialog open so multiple contacts can be registered at once
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to register')
    } finally {
      setSavingRegistration(false)
    }
  }

  const handleCheckIn = async (registrationId: string) => {
    try {
      const result = await checkIn(registrationId)
      if (!result.success) {
        throw new Error('Check-in failed')
      }
      toast.success('Checked in!')
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Check-in failed')
    }
  }

  const checkedInCount = registrations.filter((registration) => registration.vibe_checked_in_on).length
  const alreadyRegisteredIds = new Set(
    registrations
      .map((registration) => registration._vibe_contact_value)
      .filter((contactId): contactId is string => Boolean(contactId)),
  )

  const filteredContacts = contacts.filter((contact) => {
    if (alreadyRegisteredIds.has(contact.contactid)) {
      return false
    }

    if (!registerSearch) {
      return true
    }

    const name = contact.fullname ?? `${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim()
    const query = registerSearch.toLowerCase()

    return name.toLowerCase().includes(query) || (contact.emailaddress1 ?? '').toLowerCase().includes(query)
  })

  if (isLoading) {
    return (
      <PageTransition>
        <Skeleton className="h-96" />
      </PageTransition>
    )
  }

  if (!event) {
    return (
      <PageTransition>
        <p className="text-muted-foreground">Event not found.</p>
      </PageTransition>
    )
  }

  const editDefaultValues: Partial<EventFormData> = {
    vibe_name: event.vibe_name,
    vibe_description: event.vibe_description,
    vibe_start_date: event.vibe_start_date,
    vibe_end_date: event.vibe_end_date,
    vibe_max_attendees: event.vibe_max_attendees,
    vibe_category: event.vibe_category,
    vibe_venue: event._vibe_venue_value ?? undefined,
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="size-4" />
          </Button>
          <div className="flex-1">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold">{event.vibe_name}</h1>
                {event.vibe_category !== undefined && (
                  <div className="mt-1">
                    <CategoryBadge value={Number(event.vibe_category)} />
                  </div>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => navigate(`/scan?eventId=${id}`)}>
                  <ScanLine className="mr-1.5 size-3.5" /> Scan
                </Button>
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  <Edit2 className="mr-1.5 size-3.5" /> Edit
                </Button>
                <Button variant="destructive" size="sm" onClick={handleDelete}>
                  <Trash2 className="mr-1.5 size-3.5" /> Delete
                </Button>
              </div>
            </div>
          </div>
        </div>

        {eventImageUrl ? (
          <div className="overflow-hidden rounded-lg border" style={{ maxHeight: '220px' }}>
            <img
              src={eventImageUrl}
              alt={event.vibe_name ?? ''}
              className="h-full max-h-52 w-full object-cover"
            />
          </div>
        ) : (
          <div className="flex h-48 items-center justify-center rounded-lg border border-dashed bg-muted/40 text-sm text-muted-foreground">
            No event photo — upload one via Edit
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-6">
          {event.vibe_start_date && (
            <div className="flex items-center gap-2 rounded-lg border bg-card p-3 text-sm">
              <Calendar className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Start</p>
                <p className="font-medium">{formatDateTime(event.vibe_start_date)}</p>
              </div>
            </div>
          )}
          {event.vibe_end_date && (
            <div className="flex items-center gap-2 rounded-lg border bg-card p-3 text-sm">
              <Calendar className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">End</p>
                <p className="font-medium">{formatDateTime(event.vibe_end_date)}</p>
              </div>
            </div>
          )}
          {event.vibe_venuename && (
            <div className="flex items-center gap-2 rounded-lg border bg-card p-3 text-sm">
              <MapPin className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="text-xs text-muted-foreground">Venue</p>
                {event._vibe_venue_value ? (
                  <button
                    type="button"
                    className="font-medium text-primary hover:underline"
                    onClick={() => navigate(`/venues/${event._vibe_venue_value}`)}
                  >
                    {event.vibe_venuename}
                  </button>
                ) : (
                  <p className="font-medium">{event.vibe_venuename}</p>
                )}
              </div>
            </div>
          )}
          <div className="flex items-center gap-2 rounded-lg border bg-card p-3 text-sm">
            <Users className="size-4 shrink-0 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Sessions</p>
              <p className="font-medium">{sessions.length}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border bg-card p-3 text-sm">
            <Users className="size-4 shrink-0 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Registrations</p>
              <p className="font-medium">
                {registrations.length}
                {event.vibe_max_attendees ? `/${event.vibe_max_attendees}` : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 rounded-lg border bg-card p-3 text-sm">
            <CheckCircle2 className="size-4 shrink-0 text-muted-foreground" />
            <div>
              <p className="text-xs text-muted-foreground">Check-ins</p>
              <p className="font-medium">{checkedInCount}/{registrations.length}</p>
            </div>
          </div>
        </div>

        {event.vibe_description && <p className="text-muted-foreground">{event.vibe_description}</p>}

        <Tabs defaultValue="sessions">
          <TabsList>
            <TabsTrigger value="sessions">Sessions ({sessions.length})</TabsTrigger>
            <TabsTrigger value="registrations">
              <Users className="mr-1 size-3.5" />
              Registrations ({registrations.length}
              {event.vibe_max_attendees ? `/${event.vibe_max_attendees}` : ''})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="sessions" className="mt-4 space-y-4">
            <div className="flex justify-end">
              <Button size="sm" onClick={() => setSessionDialogOpen(true)}>
                <Plus className="mr-1.5 size-3.5" /> Add Session
              </Button>
            </div>
            {sessions.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-12 text-center">
                <p className="font-medium">No sessions scheduled</p>
                <p className="text-sm text-muted-foreground">Add sessions to build your agenda.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {sessions.map((session) => (
                  <div
                    key={session.vibe_sessionid}
                    className="flex cursor-pointer items-center justify-between rounded-lg border bg-card p-4 transition-colors hover:bg-accent"
                    onClick={() => navigate(`/events/${id}/sessions/${session.vibe_sessionid}`)}
                  >
                    <div>
                      <p className="font-medium">{session.vibe_title ?? session.vibe_name}</p>
                      {session.vibe_title && (
                        <p className="text-xs text-muted-foreground">{session.vibe_name}</p>
                      )}
                      {session.vibe_start_time && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {formatDateTime(session.vibe_start_time)}
                          {session.vibe_end_time ? ` → ${formatDateTime(session.vibe_end_time)}` : ''}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2 text-right text-sm text-muted-foreground">
                      <div>
                        {session.vibe_speakername && <p>{session.vibe_speakername}</p>}
                        {session.vibe_max_attendees && <p>{session.vibe_max_attendees} seats</p>}
                      </div>
                      <Button
                        size="sm"
                        variant="ghost"
                        title="Scan check-in for this session"
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/scan?sessionId=${session.vibe_sessionid}`)
                        }}
                      >
                        <ScanLine className="size-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="registrations" className="mt-4 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex gap-4 text-sm text-muted-foreground">
                <span>{registrations.length} registered</span>
                {checkedInCount > 0 && (
                  <span className="text-green-600 dark:text-green-400">{checkedInCount} checked in</span>
                )}
              </div>
              <Button size="sm" onClick={() => setRegisterDialogOpen(true)}>
                <Plus className="mr-1.5 size-3.5" /> Register
              </Button>
            </div>
            {registrations.length === 0 ? (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-12 text-center">
                <p className="font-medium">No registrations yet</p>
                <p className="text-sm text-muted-foreground">Add the first registration.</p>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="px-4 py-3 text-left font-medium">Name</th>
                      <th className="px-4 py-3 text-left font-medium">Registered</th>
                      <th className="px-4 py-3 text-left font-medium">Status</th>
                      <th className="px-4 py-3 text-left font-medium">QR</th>
                      <th className="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody>
                    {registrations.map((registration) => (
                      <tr key={registration.vibe_registrationid} className="border-t">
                        <td className="px-4 py-3 font-medium">
                          {registration.vibe_contactname ?? registration.vibe_name}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {registration.vibe_registration_date ? formatDate(registration.vibe_registration_date) : '—'}
                        </td>
                        <td className="px-4 py-3">
                          {registration.vibe_checked_in_on ? (
                            <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                              <CheckCircle2 className="size-3.5" />
                              Checked in {formatDate(registration.vibe_checked_in_on)}
                            </span>
                          ) : (
                            <span className="text-muted-foreground">Registered</span>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <Button
                            size="sm"
                            variant="ghost"
                            title="Show QR code"
                            onClick={() => setQrRegistration({
                              id: registration.vibe_registrationid,
                              contactName: registration.vibe_contactname ?? registration.vibe_name ?? 'Attendee',
                            })}
                          >
                            <QrCode className="size-4" />
                          </Button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          {!registration.vibe_checked_in_on && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleCheckIn(registration.vibe_registrationid)}
                            >
                              <CheckCircle2 className="mr-1.5 size-3.5" /> Check In
                            </Button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Event</DialogTitle>
          </DialogHeader>
          <EventForm
            defaultValues={editDefaultValues}
            onSubmit={handleEdit}
            onCancel={() => setEditOpen(false)}
            isLoading={saving}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={sessionDialogOpen} onOpenChange={setSessionDialogOpen}>
        <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add Session</DialogTitle>
          </DialogHeader>
          <SessionForm
            eventStartDate={event.vibe_start_date}
            eventEndDate={event.vibe_end_date}
            venueId={event._vibe_venue_value ?? undefined}
            onSubmit={handleAddSession}
            onCancel={() => setSessionDialogOpen(false)}
            isLoading={savingSession}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={registerDialogOpen} onOpenChange={setRegisterDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Register for Event</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input
              placeholder="Search contacts…"
              value={registerSearch}
              onChange={(event) => setRegisterSearch(event.target.value)}
            />
            <div className="max-h-72 space-y-1 overflow-y-auto">
              {filteredContacts.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  {registerSearch ? 'No contacts match your search.' : 'All contacts are already registered.'}
                </p>
              ) : (
                filteredContacts.slice(0, 50).map((contact) => (
                  <button
                    key={contact.contactid}
                    type="button"
                    disabled={savingRegistration}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors hover:bg-accent disabled:opacity-50"
                    onClick={() => handleRegister(contact.contactid)}
                  >
                    <div>
                      <p className="font-medium">
                        {contact.fullname ?? `${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim()}
                      </p>
                      {contact.emailaddress1 && (
                        <p className="text-xs text-muted-foreground">{contact.emailaddress1}</p>
                      )}
                    </div>
                    <Plus className="size-4 shrink-0 text-muted-foreground" />
                  </button>
                ))
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!qrRegistration} onOpenChange={(open) => { if (!open) setQrRegistration(null) }}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Registration QR Code</DialogTitle>
          </DialogHeader>
          {qrRegistration && (
            <div className="flex flex-col items-center gap-4 py-2">
              <p className="text-sm text-muted-foreground">{qrRegistration.contactName}</p>
              <div className="rounded-xl border bg-white p-4">
                <QRCode
                  value={`VIBE_REG:${qrRegistration.id}`}
                  size={220}
                  bgColor="#ffffff"
                  fgColor="#000000"
                />
              </div>
              <p className="text-center text-xs text-muted-foreground">
                Scan this QR code at the entrance to check in
              </p>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </PageTransition>
  )
}
