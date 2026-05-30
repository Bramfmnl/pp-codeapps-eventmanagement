import { Globe, MapPin, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import type { Vibe_venues } from '@/generated/models/Vibe_venuesModel'

interface VenueCardProps {
  venue: Vibe_venues
}

export function VenueCard({ venue }: VenueCardProps) {
  return (
    <Link to={`/venues/${venue.vibe_venueid}`}>
      <Card className="h-full cursor-pointer transition-shadow hover:shadow-md">
        <CardHeader className="pb-2">
          <h3 className="font-semibold">{venue.vibe_name ?? 'Unnamed Venue'}</h3>
        </CardHeader>
        <CardContent className="space-y-1.5 text-sm text-muted-foreground">
          {(venue.vibe_city || venue.vibe_country) && (
            <div className="flex items-center gap-1.5">
              <MapPin className="size-3.5 shrink-0" />
              <span>{[venue.vibe_city, venue.vibe_country].filter(Boolean).join(', ')}</span>
            </div>
          )}
          {venue.vibe_capacity && (
            <div className="flex items-center gap-1.5">
              <Users className="size-3.5 shrink-0" />
              <span>Capacity: {venue.vibe_capacity}</span>
            </div>
          )}
          {venue.vibe_website && (
            <div className="flex items-center gap-1.5">
              <Globe className="size-3.5 shrink-0" />
              <span className="truncate">{venue.vibe_website}</span>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
