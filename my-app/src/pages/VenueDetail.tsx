import { ArrowLeft, Globe, MapPin, Pencil, Plus, Trash2, Users } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageTransition } from '@/components/shared/PageTransition'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import type { Vibe_rooms, Vibe_roomsBase } from '@/generated/models/Vibe_roomsModel'
import type { Vibe_venuesBase } from '@/generated/models/Vibe_venuesModel'
import { useRooms } from '@/hooks/useRooms'
import { useVenue, useVenues } from '@/hooks/useVenues'

interface RoomFormState {
  vibe_name: string
  vibe_floor: string
  vibe_capacity: string
}

interface VenueFormState {
  vibe_name: string
  vibe_address: string
  vibe_city: string
  vibe_country: string
  vibe_capacity: string
  vibe_website: string
}

const emptyRoomForm = (): RoomFormState => ({ vibe_name: '', vibe_floor: '', vibe_capacity: '' })
const emptyVenueForm = (): VenueFormState => ({
  vibe_name: '',
  vibe_address: '',
  vibe_city: '',
  vibe_country: '',
  vibe_capacity: '',
  vibe_website: '',
})

export function VenueDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { venue, isLoading } = useVenue(id)
  const { update: updateVenue } = useVenues()
  const { rooms, isLoading: roomsLoading, create, update, remove } = useRooms(id)

  const [roomDialogOpen, setRoomDialogOpen] = useState(false)
  const [editingRoom, setEditingRoom] = useState<Vibe_rooms | null>(null)
  const [roomForm, setRoomForm] = useState<RoomFormState>(emptyRoomForm())
  const [savingRoom, setSavingRoom] = useState(false)

  const [editVenueOpen, setEditVenueOpen] = useState(false)
  const [venueForm, setVenueForm] = useState<VenueFormState>(emptyVenueForm())
  const [savingVenue, setSavingVenue] = useState(false)

  const openAddRoom = () => {
    setEditingRoom(null)
    setRoomForm(emptyRoomForm())
    setRoomDialogOpen(true)
  }

  const openEditRoom = (room: Vibe_rooms) => {
    setEditingRoom(room)
    setRoomForm({
      vibe_name: room.vibe_name ?? '',
      vibe_floor: room.vibe_floor ?? '',
      vibe_capacity: room.vibe_capacity ? String(room.vibe_capacity) : '',
    })
    setRoomDialogOpen(true)
  }

  const openEditVenue = () => {
    if (!venue) return

    setVenueForm({
      vibe_name: venue.vibe_name ?? '',
      vibe_address: venue.vibe_address ?? '',
      vibe_city: venue.vibe_city ?? '',
      vibe_country: venue.vibe_country ?? '',
      vibe_capacity: venue.vibe_capacity ? String(venue.vibe_capacity) : '',
      vibe_website: venue.vibe_website ?? '',
    })
    setEditVenueOpen(true)
  }

  const handleSaveVenue = async () => {
    if (!id || !venueForm.vibe_name.trim()) return

    setSavingVenue(true)
    try {
      const result = await updateVenue(id, {
        vibe_name: venueForm.vibe_name.trim(),
        vibe_address: venueForm.vibe_address.trim() || undefined,
        vibe_city: venueForm.vibe_city.trim() || undefined,
        vibe_country: venueForm.vibe_country.trim() || undefined,
        vibe_capacity: venueForm.vibe_capacity ? Number(venueForm.vibe_capacity) : undefined,
        vibe_website: venueForm.vibe_website.trim() || undefined,
      } as Partial<Omit<Vibe_venuesBase, 'vibe_venueid'>>)

      if (!result.success) {
        const errMsg = typeof result.error === 'string' ? result.error : result.error instanceof Error ? result.error.message : 'Update failed'
        throw new Error(errMsg)
      }

      toast.success('Venue updated')
      setEditVenueOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update venue')
    } finally {
      setSavingVenue(false)
    }
  }

  const handleSaveRoom = async () => {
    if (!roomForm.vibe_name.trim() || !id) return
    setSavingRoom(true)
    try {
      if (editingRoom) {
        const nameNorm = roomForm.vibe_name.trim().toLowerCase()
        const floorNorm = roomForm.vibe_floor.trim().toLowerCase()
        const duplicate = rooms.find(
          (room) =>
            room.vibe_roomid !== editingRoom.vibe_roomid &&
            (room.vibe_name ?? '').toLowerCase() === nameNorm &&
            (room.vibe_floor ?? '').toLowerCase() === floorNorm,
        )
        if (duplicate) {
          toast.error(`A room named "${roomForm.vibe_name.trim()}" on floor "${roomForm.vibe_floor || 'N/A'}" already exists in this venue.`)
          setSavingRoom(false)
          return
        }
        const result = await update(editingRoom.vibe_roomid, {
          vibe_name: roomForm.vibe_name,
          vibe_floor: roomForm.vibe_floor || undefined,
          vibe_capacity: roomForm.vibe_capacity ? Number(roomForm.vibe_capacity) : undefined,
        } as Partial<Omit<Vibe_roomsBase, 'vibe_roomid'>>)
        if (!result.success) {
          const errMsg = typeof result.error === 'string' ? result.error : result.error instanceof Error ? result.error.message : 'Update failed'
          throw new Error(errMsg)
        }
        toast.success('Room updated')
      } else {
        const nameNorm = roomForm.vibe_name.trim().toLowerCase()
        const floorNorm = roomForm.vibe_floor.trim().toLowerCase()
        const duplicate = rooms.find(
          (room) =>
            (room.vibe_name ?? '').toLowerCase() === nameNorm &&
            (room.vibe_floor ?? '').toLowerCase() === floorNorm,
        )
        if (duplicate) {
          toast.error(`A room named "${roomForm.vibe_name.trim()}" on floor "${roomForm.vibe_floor || 'N/A'}" already exists in this venue.`)
          setSavingRoom(false)
          return
        }
        const result = await create({
          vibe_name: roomForm.vibe_name,
          vibe_floor: roomForm.vibe_floor || undefined,
          vibe_capacity: roomForm.vibe_capacity ? Number(roomForm.vibe_capacity) : undefined,
          'vibe_venue@odata.bind': `/vibe_venues(${id})`,
        } as unknown as Omit<Vibe_roomsBase, 'vibe_roomid'>)
        if (!result.success) {
          const errMsg = typeof result.error === 'string' ? result.error : result.error instanceof Error ? result.error.message : 'Create failed'
          throw new Error(errMsg)
        }
        toast.success('Room added')
      }
      setRoomDialogOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to save room')
    } finally {
      setSavingRoom(false)
    }
  }

  const handleDeleteRoom = async (room: Vibe_rooms) => {
    if (!window.confirm(`Delete room "${room.vibe_name}"? This cannot be undone.`)) return
    try {
      await remove(room.vibe_roomid)
      toast.success('Room deleted')
    } catch {
      toast.error('Failed to delete room')
    }
  }

  if (isLoading) {
    return (
      <PageTransition>
        <Skeleton className="h-96" />
      </PageTransition>
    )
  }

  if (!venue) {
    return (
      <PageTransition>
        <p className="text-muted-foreground">Venue not found.</p>
      </PageTransition>
    )
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="size-4" />
          </Button>
          <div className="flex flex-1 items-center justify-between gap-4">
            <h1 className="text-2xl font-bold">{venue.vibe_name}</h1>
            <Button variant="outline" size="sm" onClick={openEditVenue}>
              <Pencil className="mr-2 size-4" /> Edit
            </Button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {(venue.vibe_city || venue.vibe_country || venue.vibe_address) && (
            <div className="flex items-center gap-2 text-sm">
              <MapPin className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="font-medium">Location</p>
                <p className="text-muted-foreground">
                  {[venue.vibe_address, venue.vibe_city, venue.vibe_country].filter(Boolean).join(', ')}
                </p>
              </div>
            </div>
          )}
          {venue.vibe_capacity && (
            <div className="flex items-center gap-2 text-sm">
              <Users className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="font-medium">Capacity</p>
                <p className="text-muted-foreground">{venue.vibe_capacity}</p>
              </div>
            </div>
          )}
          {venue.vibe_website && (
            <div className="flex items-center gap-2 text-sm">
              <Globe className="size-4 shrink-0 text-muted-foreground" />
              <div>
                <p className="font-medium">Website</p>
                <a
                  href={venue.vibe_website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary hover:underline"
                >
                  {venue.vibe_website}
                </a>
              </div>
            </div>
          )}
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Rooms ({rooms.length})</h2>
            <Button size="sm" onClick={openAddRoom}>
              <Plus className="mr-1.5 size-3.5" /> Add Room
            </Button>
          </div>

          {roomsLoading ? (
            <Skeleton className="h-32" />
          ) : rooms.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-center">
              <p className="font-medium">No rooms yet</p>
              <p className="text-sm text-muted-foreground">Add rooms to this venue.</p>
              <Button size="sm" variant="outline" className="mt-1" onClick={openAddRoom}>
                <Plus className="mr-1.5 size-3.5" /> Add Room
              </Button>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {rooms.map((room) => (
                <Card key={room.vibe_roomid}>
                  <CardContent className="space-y-1 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium">{room.vibe_name ?? 'Unnamed Room'}</p>
                      <div className="flex shrink-0 gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7"
                          onClick={() => openEditRoom(room)}
                        >
                          <Pencil className="size-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-7 text-destructive hover:text-destructive"
                          onClick={() => handleDeleteRoom(room)}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                    {room.vibe_floor && <p className="text-sm text-muted-foreground">Floor {room.vibe_floor}</p>}
                    {room.vibe_capacity && (
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Users className="size-3.5" />
                        <span>Capacity: {room.vibe_capacity}</span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>

      <Dialog open={editVenueOpen} onOpenChange={setEditVenueOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Venue</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="venue-name">Venue Name *</Label>
              <Input
                id="venue-name"
                value={venueForm.vibe_name}
                onChange={(event) => setVenueForm((prev) => ({ ...prev, vibe_name: event.target.value }))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="venue-address">Address</Label>
              <Input
                id="venue-address"
                value={venueForm.vibe_address}
                onChange={(event) => setVenueForm((prev) => ({ ...prev, vibe_address: event.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="venue-city">City</Label>
                <Input
                  id="venue-city"
                  value={venueForm.vibe_city}
                  onChange={(event) => setVenueForm((prev) => ({ ...prev, vibe_city: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="venue-country">Country</Label>
                <Input
                  id="venue-country"
                  value={venueForm.vibe_country}
                  onChange={(event) => setVenueForm((prev) => ({ ...prev, vibe_country: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="venue-capacity">Capacity</Label>
                <Input
                  id="venue-capacity"
                  type="number"
                  min={1}
                  value={venueForm.vibe_capacity}
                  onChange={(event) => setVenueForm((prev) => ({ ...prev, vibe_capacity: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="venue-website">Website</Label>
                <Input
                  id="venue-website"
                  type="url"
                  value={venueForm.vibe_website}
                  onChange={(event) => setVenueForm((prev) => ({ ...prev, vibe_website: event.target.value }))}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setEditVenueOpen(false)}>
                Cancel
              </Button>
              <Button disabled={!venueForm.vibe_name.trim() || savingVenue} onClick={handleSaveVenue}>
                {savingVenue ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={roomDialogOpen} onOpenChange={setRoomDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{editingRoom ? 'Edit Room' : 'Add Room'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="r-name">Room Name *</Label>
              <Input
                id="r-name"
                value={roomForm.vibe_name}
                onChange={(event) => setRoomForm((prev) => ({ ...prev, vibe_name: event.target.value }))}
                placeholder="e.g. Auditorium A"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="r-floor">Floor</Label>
                <Input
                  id="r-floor"
                  value={roomForm.vibe_floor}
                  onChange={(event) => setRoomForm((prev) => ({ ...prev, vibe_floor: event.target.value }))}
                  placeholder="e.g. 2"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="r-cap">Capacity</Label>
                <Input
                  id="r-cap"
                  type="number"
                  min={1}
                  value={roomForm.vibe_capacity}
                  onChange={(event) => setRoomForm((prev) => ({ ...prev, vibe_capacity: event.target.value }))}
                  placeholder="e.g. 50"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setRoomDialogOpen(false)}>
                Cancel
              </Button>
              <Button disabled={!roomForm.vibe_name.trim() || savingRoom} onClick={handleSaveRoom}>
                {savingRoom ? 'Saving…' : editingRoom ? 'Save Changes' : 'Add Room'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageTransition>
  )
}
