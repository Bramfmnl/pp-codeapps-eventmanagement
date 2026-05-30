import { useEffect, useMemo, useState } from 'react'
import { Calendar, MapPin, Users } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command'
import { useContacts } from '@/hooks/useContacts'
import { useEvents } from '@/hooks/useEvents'
import { useVenues } from '@/hooks/useVenues'

interface GlobalSearchProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function GlobalSearch({ open, onOpenChange }: GlobalSearchProps) {
  const navigate = useNavigate()
  const { contacts } = useContacts()
  const { events } = useEvents()
  const { venues } = useVenues()
  const [query, setQuery] = useState('')

  useEffect(() => {
    if (!open) {
      setQuery('')
    }
  }, [open])

  const normalizedQuery = query.trim().toLowerCase()
  const filtered = useMemo(
    () => ({
      events: events
        .filter((event) => !normalizedQuery || (event.vibe_name ?? '').toLowerCase().includes(normalizedQuery))
        .slice(0, 5),
      venues: venues
        .filter((venue) => !normalizedQuery || (venue.vibe_name ?? '').toLowerCase().includes(normalizedQuery))
        .slice(0, 5),
      contacts: contacts
        .filter((contact) => !normalizedQuery || (contact.fullname ?? '').toLowerCase().includes(normalizedQuery))
        .slice(0, 5),
    }),
    [contacts, events, normalizedQuery, venues],
  )

  const handleNavigate = (path: string) => {
    navigate(path)
    onOpenChange(false)
  }

  return (
    <CommandDialog open={open} onOpenChange={onOpenChange}>
      <CommandInput placeholder="Search events, venues, contacts..." value={query} onValueChange={setQuery} />
      <CommandList>
        <CommandEmpty>No results found.</CommandEmpty>
        <CommandGroup heading="Events">
          {filtered.events.map((event) => (
            <CommandItem key={event.vibe_eventid} onSelect={() => handleNavigate(`/events/${event.vibe_eventid}`)}>
              <Calendar className="mr-2 size-4" />
              {event.vibe_name}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Venues">
          {filtered.venues.map((venue) => (
            <CommandItem key={venue.vibe_venueid} onSelect={() => handleNavigate(`/venues/${venue.vibe_venueid}`)}>
              <MapPin className="mr-2 size-4" />
              {venue.vibe_name}
            </CommandItem>
          ))}
        </CommandGroup>
        <CommandGroup heading="Contacts">
          {filtered.contacts.map((contact) => (
            <CommandItem key={contact.contactid} onSelect={() => handleNavigate(`/contacts/${contact.contactid}`)}>
              <Users className="mr-2 size-4" />
              {contact.fullname}
            </CommandItem>
          ))}
        </CommandGroup>
      </CommandList>
    </CommandDialog>
  )
}
