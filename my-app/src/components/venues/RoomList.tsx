import { DoorOpen, Users } from 'lucide-react'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card, CardContent } from '@/components/ui/card'
import type { Vibe_rooms } from '@/generated/models/Vibe_roomsModel'

interface RoomListProps {
  rooms: Vibe_rooms[]
}

export function RoomList({ rooms }: RoomListProps) {
  if (rooms.length === 0) {
    return <EmptyState icon={<DoorOpen className="size-8" />} title="No rooms" description="No rooms found for this venue." />
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((room) => (
        <Card key={room.vibe_roomid}>
          <CardContent className="space-y-1 p-4">
            <p className="font-medium">{room.vibe_name ?? 'Unnamed Room'}</p>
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
  )
}
