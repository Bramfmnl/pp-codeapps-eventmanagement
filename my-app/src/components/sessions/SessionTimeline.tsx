import { useMemo } from 'react'
import { Clock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import type { Vibe_sessions } from '@/generated/models/Vibe_sessionsModel'
import { formatDate } from '@/lib/utils'
import { EmptyState } from '@/components/shared/EmptyState'
import { SessionCard } from './SessionCard'

interface SessionTimelineProps {
  sessions: Vibe_sessions[]
  eventStartDate?: string
}

export function SessionTimeline({ sessions, eventStartDate }: SessionTimelineProps) {
  const navigate = useNavigate()

  const groupedSessions = useMemo(() => {
    return sessions.reduce<Record<string, Vibe_sessions[]>>((groups, session) => {
      const key = session.vibe_start_time
        ? formatDate(session.vibe_start_time)
        : eventStartDate
          ? formatDate(eventStartDate)
          : 'Unscheduled'

      groups[key] = [...(groups[key] ?? []), session]
      return groups
    }, {})
  }, [eventStartDate, sessions])

  if (sessions.length === 0) {
    return (
      <EmptyState
        icon={<Clock className="size-10" />}
        title="No sessions scheduled"
        description="Add sessions to build your agenda."
      />
    )
  }

  return (
    <div className="space-y-6">
      {Object.entries(groupedSessions).map(([day, daySessions]) => (
        <div key={day} className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{day}</h3>
          <div className="grid gap-4 lg:grid-cols-2">
            {daySessions.map((session) => {
              const eventId = session._vibe_event_value

              return (
                <SessionCard
                  key={session.vibe_sessionid}
                  session={session}
                  onClick={eventId ? () => navigate(`/events/${eventId}/sessions/${session.vibe_sessionid}`) : undefined}
                />
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}
