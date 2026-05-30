import { Link } from 'react-router-dom'
import { Clock, MapPin, User } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import type { Vibe_sessions } from '@/generated/models/Vibe_sessionsModel'
import { formatTime } from '@/lib/utils'

interface SessionCardProps {
  session: Vibe_sessions
  onClick?: () => void
}

export function SessionCard({ session, onClick }: SessionCardProps) {
  const content = (
    <Card className="transition-all hover:shadow-md">
      <CardHeader>
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2">
            <CardTitle className="text-lg">{session.vibe_title}</CardTitle>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Clock className="size-4" />
              <span>
                {formatTime(session.vibe_start_time)} - {formatTime(session.vibe_end_time)}
              </span>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <User className="size-4" />
          <span>{session.vibe_speakername ?? 'Speaker TBD'}</span>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="size-4" />
          <span>{session.vibe_roomname ?? 'Room TBD'}</span>
        </div>
        <p>{session.vibe_max_attendees ? `${session.vibe_max_attendees} attendee capacity` : 'Open attendance'}</p>
      </CardContent>
    </Card>
  )

  if (onClick) {
    return <div className="cursor-pointer" onClick={onClick}>{content}</div>
  }

  const eventId = session._vibe_event_value
  const destination = eventId ? `/events/${eventId}/sessions/${session.vibe_sessionid}` : '#'

  return <Link to={destination}>{content}</Link>
}
