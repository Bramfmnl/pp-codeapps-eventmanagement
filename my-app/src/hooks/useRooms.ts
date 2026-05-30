import { useCallback, useEffect, useState } from 'react'
import type { IOperationResult } from '@microsoft/power-apps/data'
import { Vibe_roomsService } from '@/generated'
import type { Vibe_rooms, Vibe_roomsBase } from '@/generated/models/Vibe_roomsModel'

function getOperationError(result: { success: boolean; error?: unknown }): string {
  if (typeof result.error === 'string') {
    return result.error
  }

  if (result.error instanceof Error) {
    return result.error.message
  }

  return 'The operation failed.'
}

export function useRooms(venueId?: string) {
  const [rooms, setRooms] = useState<Vibe_rooms[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const options = venueId
        ? { filter: `_vibe_venue_value eq '${venueId}'`, orderBy: ['vibe_name asc'] }
        : { orderBy: ['vibe_name asc'] }
      const result = await Vibe_roomsService.getAll(options)
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setRooms(result.data ?? [])
    } catch (caughtError) {
      setRooms([])
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load rooms')
    } finally {
      setIsLoading(false)
    }
  }, [venueId])

  useEffect(() => {
    void refetch()
  }, [refetch])

  const create = useCallback(async (record: Omit<Vibe_roomsBase, 'vibe_roomid'>): Promise<IOperationResult<Vibe_rooms>> => {
    const result = await Vibe_roomsService.create(record)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const update = useCallback(async (id: string, fields: Partial<Omit<Vibe_roomsBase, 'vibe_roomid'>>): Promise<IOperationResult<Vibe_rooms>> => {
    const result = await Vibe_roomsService.update(id, fields)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const remove = useCallback(async (id: string): Promise<void> => {
    await Vibe_roomsService.delete(id)
    await refetch()
  }, [refetch])

  return { rooms, isLoading, error, refetch, create, update, remove }
}
