import { MapPin, Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageTransition } from '@/components/shared/PageTransition'
import { ViewToolbar } from '@/components/shared/ViewToolbar'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { VenueCard } from '@/components/venues/VenueCard'
import { useVenues } from '@/hooks/useVenues'
import { useViewConfig } from '@/hooks/useViewConfig'

const availableColumns = [
  { key: 'name', label: 'Name' },
  { key: 'city', label: 'City' },
  { key: 'country', label: 'Country' },
  { key: 'capacity', label: 'Capacity' },
  { key: 'website', label: 'Website' },
]

export function VenuesList() {
  const navigate = useNavigate()
  const { venues, isLoading } = useVenues()
  const [search, setSearch] = useState('')
  const { mode, columns, handleModeChange, handleColumnsChange } = useViewConfig('venues', 'grid', availableColumns)

  const filtered = useMemo(() => {
    const normalizedSearch = search.toLowerCase()

    return venues.filter((venue) => {
      if (!normalizedSearch) return true

      return [venue.vibe_name, venue.vibe_city, venue.vibe_country, venue.vibe_website]
        .some((value) => (value ?? '').toLowerCase().includes(normalizedSearch))
    })
  }, [search, venues])

  const enabledColumns = new Set(columns.filter((column) => column.enabled).map((column) => column.key))

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold">Venues</h1>
          <ViewToolbar
            entityKey="venues"
            mode={mode}
            onModeChange={handleModeChange}
            columns={columns}
            onColumnsChange={(nextColumns) => handleColumnsChange(nextColumns.filter((column) => column.enabled).map((column) => column.key))}
          />
        </div>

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
        ) : mode === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((venue) => (
              <VenueCard key={venue.vibe_venueid} venue={venue} />
            ))}
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  {enabledColumns.has('name') && <TableHead className="px-4">Name</TableHead>}
                  {enabledColumns.has('city') && <TableHead className="px-4">City</TableHead>}
                  {enabledColumns.has('country') && <TableHead className="px-4">Country</TableHead>}
                  {enabledColumns.has('capacity') && <TableHead className="px-4">Capacity</TableHead>}
                  {enabledColumns.has('website') && <TableHead className="px-4">Website</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((venue) => (
                  <TableRow
                    key={venue.vibe_venueid}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => navigate(`/venues/${venue.vibe_venueid}`)}
                  >
                    {enabledColumns.has('name') && <TableCell className="px-4 font-medium">{venue.vibe_name ?? 'Unnamed Venue'}</TableCell>}
                    {enabledColumns.has('city') && <TableCell className="px-4">{venue.vibe_city ?? '—'}</TableCell>}
                    {enabledColumns.has('country') && <TableCell className="px-4">{venue.vibe_country ?? '—'}</TableCell>}
                    {enabledColumns.has('capacity') && <TableCell className="px-4">{venue.vibe_capacity ?? '—'}</TableCell>}
                    {enabledColumns.has('website') && <TableCell className="px-4">{venue.vibe_website ?? '—'}</TableCell>}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </PageTransition>
  )
}
