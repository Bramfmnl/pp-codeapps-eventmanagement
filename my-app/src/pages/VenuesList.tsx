import { MapPin, Search } from 'lucide-react'
import { useState } from 'react'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageTransition } from '@/components/shared/PageTransition'
import { VenueCard } from '@/components/venues/VenueCard'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useVenues } from '@/hooks/useVenues'

export function VenuesList() {
  const { venues, isLoading } = useVenues()
  const [search, setSearch] = useState('')

  const filtered = venues.filter(
    (venue) => !search || (venue.vibe_name ?? '').toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <PageTransition>
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Venues</h1>
        <div className="relative max-w-sm">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search venues..."
            className="pl-8"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>
        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3].map((index) => (
              <Skeleton key={index} className="h-40" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<MapPin className="size-10" />} title="No venues found" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((venue) => (
              <VenueCard key={venue.vibe_venueid} venue={venue} />
            ))}
          </div>
        )}
      </div>
    </PageTransition>
  )
}
