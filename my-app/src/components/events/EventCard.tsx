import { Calendar, MapPin, Users } from 'lucide-react'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { CategoryBadge } from '@/components/shared/CategoryBadge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import type { Vibe_events } from '@/generated/models/Vibe_eventsModel'
import { formatDate } from '@/lib/utils'

interface EventCardProps {
  event: Vibe_events
}

export function EventCard({ event }: EventCardProps) {
  return (
    <motion.div whileHover={{ y: -2 }} transition={{ duration: 0.15 }}>
      <Link to={`/events/${event.vibe_eventid}`}>
        <Card className="h-full cursor-pointer transition-shadow hover:shadow-md">
          {event.vibe_image_url && (
            <div className="h-40 overflow-hidden rounded-t-lg">
              <img
                src={event.vibe_image_url}
                alt={event.vibe_name ?? ''}
                className="h-full w-full object-cover"
              />
            </div>
          )}
          <CardHeader className="pb-2">
            <div className="flex items-start justify-between gap-2">
              <h3 className="line-clamp-2 font-semibold leading-tight">{event.vibe_name ?? 'Unnamed Event'}</h3>
              {event.vibe_category !== undefined && <CategoryBadge value={Number(event.vibe_category)} />}
            </div>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-muted-foreground">
            {event.vibe_start_date && (
              <div className="flex items-center gap-1.5">
                <Calendar className="size-3.5 shrink-0" />
                <span>{formatDate(event.vibe_start_date)}</span>
              </div>
            )}
            {event.vibe_venuename && (
              <div className="flex items-center gap-1.5">
                <MapPin className="size-3.5 shrink-0" />
                <span className="truncate">{event.vibe_venuename}</span>
              </div>
            )}
            {event.vibe_max_attendees && (
              <div className="flex items-center gap-1.5">
                <Users className="size-3.5 shrink-0" />
                <span>Max {event.vibe_max_attendees}</span>
              </div>
            )}
          </CardContent>
        </Card>
      </Link>
    </motion.div>
  )
}
