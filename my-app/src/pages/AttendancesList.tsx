import { CheckCircle2, Clock, Search, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageTransition } from '@/components/shared/PageTransition'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useContacts } from '@/hooks/useContacts'
import { useSessionAttendance } from '@/hooks/useSessionAttendance'
import { useSessions } from '@/hooks/useSessions'
import { formatDateTime } from '@/lib/utils'

export function AttendancesList() {
  const { attendances, isLoading } = useSessionAttendance()
  const { sessions } = useSessions()
  const { contacts } = useContacts()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')

  const sessionMap = useMemo(
    () => new Map(sessions.map((s) => [s.vibe_sessionid, s])),
    [sessions],
  )

  const contactMap = useMemo(
    () => new Map(contacts.map((c) => [c.contactid, c])),
    [contacts],
  )

  const getContactName = (contactId: string | undefined) => {
    if (!contactId) return '—'
    const c = contactMap.get(contactId)
    if (!c) return '—'
    return c.fullname ?? (`${c.firstname ?? ''} ${c.lastname ?? ''}`.trim() || '—')
  }

  const getSessionTitle = (sessionId: string | undefined) => {
    if (!sessionId) return '—'
    const s = sessionMap.get(sessionId)
    return s?.vibe_title ?? s?.vibe_name ?? '—'
  }

  const getEventName = (sessionId: string | undefined) => {
    if (!sessionId) return '—'
    const s = sessionMap.get(sessionId)
    return s?.vibe_eventname ?? '—'
  }

  const filtered = useMemo(() => {
    if (!search) return attendances
    const q = search.toLowerCase()
    return attendances.filter((a) => {
      const contact = getContactName(a._vibe_contact_value).toLowerCase()
      const session = getSessionTitle(a._vibe_session_value).toLowerCase()
      const event = getEventName(a._vibe_session_value).toLowerCase()
      return contact.includes(q) || session.includes(q) || event.includes(q)
    })
  }, [attendances, search, sessionMap, contactMap])

  const checkedInCount = attendances.filter((a) => a.vibe_checked_in_on).length

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Session Attendances</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              {attendances.length} total · {checkedInCount} checked in
            </p>
          </div>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search by contact, session, or event..."
            className="pl-8"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3, 4, 5].map((i) => <Skeleton key={i} className="h-14" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Users className="size-10" />} title="No attendances found" />
        ) : (
          <div className="overflow-hidden rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted/50 text-left">
                <tr>
                  <th className="px-4 py-3 font-medium">Contact</th>
                  <th className="px-4 py-3 font-medium">Session</th>
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium">Checked In</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((attendance) => {
                  const session = attendance._vibe_session_value ? sessionMap.get(attendance._vibe_session_value) : undefined
                  return (
                    <tr
                      key={attendance.vibe_sessionattendanceid}
                      className="cursor-pointer border-t hover:bg-muted/50"
                      onClick={() => {
                        if (session?._vibe_event_value && session?.vibe_sessionid) {
                          navigate(`/events/${session._vibe_event_value}/sessions/${session.vibe_sessionid}`)
                        }
                      }}
                    >
                      <td className="px-4 py-3 font-medium">
                        {getContactName(attendance._vibe_contact_value)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {getSessionTitle(attendance._vibe_session_value)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {getEventName(attendance._vibe_session_value)}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {attendance.vibe_checked_in_on
                          ? <span className="flex items-center gap-1"><Clock className="size-3" />{formatDateTime(attendance.vibe_checked_in_on)}</span>
                          : '—'}
                      </td>
                      <td className="px-4 py-3">
                        {attendance.vibe_checked_in_on ? (
                          <span className="flex items-center gap-1 text-green-600 dark:text-green-400">
                            <CheckCircle2 className="size-3.5" /> Checked in
                          </span>
                        ) : (
                          <span className="text-muted-foreground">Registered</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
