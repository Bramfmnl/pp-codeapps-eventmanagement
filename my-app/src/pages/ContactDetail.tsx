import { ArrowLeft, Briefcase, CheckCircle2, Circle, Mail, Pencil, Phone } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageTransition } from '@/components/shared/PageTransition'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ContactsBase } from '@/generated/models/ContactsModel'
import { useContactActivity } from '@/hooks/useContactActivity'
import { useContact } from '@/hooks/useContacts'
import { useEvents } from '@/hooks/useEvents'
import { useSessions } from '@/hooks/useSessions'
import { formatDateTime } from '@/lib/utils'

interface ContactFormState {
  firstname: string
  lastname: string
  emailaddress1: string
  telephone1: string
  jobtitle: string
  company: string
}

const emptyForm = (): ContactFormState => ({
  firstname: '',
  lastname: '',
  emailaddress1: '',
  telephone1: '',
  jobtitle: '',
  company: '',
})

function CheckInStatus({ checkedInOn }: { checkedInOn?: string }) {
  return checkedInOn ? (
    <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
      <CheckCircle2 className="size-4 shrink-0" />
      <div>
        <p className="font-medium">Checked in</p>
        <p className="text-xs text-muted-foreground">{formatDateTime(checkedInOn)}</p>
      </div>
    </div>
  ) : (
    <div className="flex items-center gap-2 text-muted-foreground">
      <Circle className="size-4 shrink-0" />
      <span>Not checked in</span>
    </div>
  )
}

export function ContactDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { contact, isLoading, update } = useContact(id)
  const { registrations, sessionAttendances, counts, isLoading: isActivityLoading, error: activityError } = useContactActivity(id)
  const { events } = useEvents()
  const { sessions } = useSessions()
  const [editOpen, setEditOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<ContactFormState>(emptyForm())

  const eventMap = useMemo(() => new Map(events.map((event) => [event.vibe_eventid, event])), [events])
  const sessionMap = useMemo(() => new Map(sessions.map((session) => [session.vibe_sessionid, session])), [sessions])

  const openEdit = () => {
    if (!contact) return

    setForm({
      firstname: contact.firstname ?? '',
      lastname: contact.lastname ?? '',
      emailaddress1: contact.emailaddress1 ?? '',
      telephone1: contact.telephone1 ?? '',
      jobtitle: contact.jobtitle ?? '',
      company: contact.company ?? '',
    })
    setEditOpen(true)
  }

  const handleSave = async () => {
    if (!form.lastname.trim()) {
      toast.error('Last name is required')
      return
    }

    setSaving(true)
    try {
      const result = await update({
        firstname: form.firstname.trim() || undefined,
        lastname: form.lastname.trim(),
        emailaddress1: form.emailaddress1.trim() || undefined,
        telephone1: form.telephone1.trim() || undefined,
        jobtitle: form.jobtitle.trim() || undefined,
        company: form.company.trim() || undefined,
      } as Partial<Omit<ContactsBase, 'address1_addressid'>>)

      if (!result.success) {
        const message = typeof result.error === 'string' ? result.error : result.error instanceof Error ? result.error.message : 'Update failed'
        throw new Error(message)
      }

      toast.success('Contact updated')
      setEditOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update contact')
    } finally {
      setSaving(false)
    }
  }

  if (isLoading) {
    return (
      <PageTransition>
        <Skeleton className="h-96" />
      </PageTransition>
    )
  }

  if (!contact) {
    return (
      <PageTransition>
        <p className="text-muted-foreground">Contact not found.</p>
      </PageTransition>
    )
  }

  const displayName = contact.fullname ?? `${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim()
  const initials = ((contact.firstname?.[0] ?? '') + (contact.lastname?.[0] ?? '')).toUpperCase() || 'C'

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="size-4" />
          </Button>
          <div className="flex flex-1 items-center justify-between gap-4">
            <h1 className="text-2xl font-bold">Contact Detail</h1>
            <Button variant="outline" size="sm" onClick={openEdit}>
              <Pencil className="mr-2 size-4" /> Edit
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Events Registered</p>
              <p className="mt-1 text-2xl font-semibold">{counts.totalRegistrations}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Events Checked In</p>
              <p className="mt-1 text-2xl font-semibold">{counts.checkedInRegistrations}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Sessions Registered</p>
              <p className="mt-1 text-2xl font-semibold">{counts.totalSessionAttendances}</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">Sessions Checked In</p>
              <p className="mt-1 text-2xl font-semibold">{counts.checkedInSessionAttendances}</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="flex h-auto w-full flex-wrap justify-start gap-2 bg-transparent p-0">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="registrations" className="gap-2">
              <span>Registrations</span>
              <Badge variant="secondary">{counts.totalRegistrations}</Badge>
            </TabsTrigger>
            <TabsTrigger value="sessions" className="gap-2">
              <span>Sessions</span>
              <Badge variant="secondary">{counts.totalSessionAttendances}</Badge>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="flex items-center gap-4">
              <Avatar className="size-16">
                <AvatarImage src={contact.entityimage_url} />
                <AvatarFallback className="text-lg">{initials}</AvatarFallback>
              </Avatar>
              <div>
                <p className="text-xl font-semibold">{displayName}</p>
                {contact.jobtitle && <p className="text-muted-foreground">{contact.jobtitle}</p>}
                {contact.company && <p className="text-sm text-muted-foreground">{contact.company}</p>}
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {contact.emailaddress1 && (
                <div className="flex items-center gap-2 text-sm">
                  <Mail className="size-4 shrink-0 text-muted-foreground" />
                  <a href={`mailto:${contact.emailaddress1}`} className="text-primary hover:underline">
                    {contact.emailaddress1}
                  </a>
                </div>
              )}
              {contact.telephone1 && (
                <div className="flex items-center gap-2 text-sm">
                  <Phone className="size-4 shrink-0 text-muted-foreground" />
                  <a href={`tel:${contact.telephone1}`} className="hover:underline">
                    {contact.telephone1}
                  </a>
                </div>
              )}
              {contact.company && (
                <div className="flex items-center gap-2 text-sm">
                  <Briefcase className="size-4 shrink-0 text-muted-foreground" />
                  <span>{contact.company}</span>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="registrations" className="space-y-4">
            {isActivityLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : activityError ? (
              <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                {activityError}
              </div>
            ) : registrations.length === 0 ? (
              <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                No registrations found for this contact.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Event</TableHead>
                      <TableHead>Registered On</TableHead>
                      <TableHead>Check-in Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {registrations.map((registration) => {
                      const eventName = registration._vibe_event_value
                        ? eventMap.get(registration._vibe_event_value)?.vibe_name
                        : undefined

                      return (
                        <TableRow key={registration.vibe_registrationid}>
                          <TableCell className="font-medium">{eventName ?? registration.vibe_name ?? '—'}</TableCell>
                          <TableCell>{formatDateTime(registration.vibe_registration_date)}</TableCell>
                          <TableCell>
                            <CheckInStatus checkedInOn={registration.vibe_checked_in_on} />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>

          <TabsContent value="sessions" className="space-y-4">
            {isActivityLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : activityError ? (
              <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-4 text-sm text-destructive">
                {activityError}
              </div>
            ) : sessionAttendances.length === 0 ? (
              <div className="rounded-lg border border-dashed py-12 text-center text-sm text-muted-foreground">
                No session attendances found for this contact.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Session</TableHead>
                      <TableHead>Event</TableHead>
                      <TableHead>Check-in Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sessionAttendances.map((attendance) => {
                      const session = attendance._vibe_session_value ? sessionMap.get(attendance._vibe_session_value) : undefined
                      const eventName = session?._vibe_event_value ? eventMap.get(session._vibe_event_value)?.vibe_name : undefined

                      return (
                        <TableRow key={attendance.vibe_sessionattendanceid}>
                          <TableCell className="font-medium">{session?.vibe_title ?? session?.vibe_name ?? attendance.vibe_name ?? '—'}</TableCell>
                          <TableCell>{eventName ?? '—'}</TableCell>
                          <TableCell>
                            <CheckInStatus checkedInOn={attendance.vibe_checked_in_on} />
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Contact</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contact-firstname">First Name</Label>
                <Input
                  id="contact-firstname"
                  value={form.firstname}
                  onChange={(event) => setForm((prev) => ({ ...prev, firstname: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-lastname">Last Name *</Label>
                <Input
                  id="contact-lastname"
                  value={form.lastname}
                  onChange={(event) => setForm((prev) => ({ ...prev, lastname: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contact-email">Email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={form.emailaddress1}
                  onChange={(event) => setForm((prev) => ({ ...prev, emailaddress1: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-phone">Phone</Label>
                <Input
                  id="contact-phone"
                  value={form.telephone1}
                  onChange={(event) => setForm((prev) => ({ ...prev, telephone1: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contact-jobtitle">Job Title</Label>
                <Input
                  id="contact-jobtitle"
                  value={form.jobtitle}
                  onChange={(event) => setForm((prev) => ({ ...prev, jobtitle: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-company">Company</Label>
                <Input
                  id="contact-company"
                  value={form.company}
                  onChange={(event) => setForm((prev) => ({ ...prev, company: event.target.value }))}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button disabled={!form.lastname.trim() || saving} onClick={handleSave}>
                {saving ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageTransition>
  )
}
