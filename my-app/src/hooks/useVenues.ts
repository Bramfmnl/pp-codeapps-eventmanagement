import { useCallback, useEffect, useState } from 'react'
import type { IOperationResult } from '@microsoft/power-apps/data'
import { Vibe_venuesService } from '@/generated'
import type { Vibe_venues, Vibe_venuesBase } from '@/generated/models/Vibe_venuesModel'

interface UseVenuesReturn {
  venues: Vibe_venues[]
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
  create: (record: Omit<Vibe_venuesBase, 'vibe_venueid'>) => Promise<IOperationResult<Vibe_venues>>
  update: (id: string, fields: Partial<Omit<Vibe_venuesBase, 'vibe_venueid'>>) => Promise<IOperationResult<Vibe_venues>>
  remove: (id: string) => Promise<void>
}

function getOperationError(result: { success: boolean; error?: unknown }): string {
  if (typeof result.error === 'string') {
    return result.error
  }

  if (result.error instanceof Error) {
    return result.error.message
  }

  return 'The operation failed.'
}

export function useVenues(): UseVenuesReturn {
  const [venues, setVenues] = useState<Vibe_venues[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const result = await Vibe_venuesService.getAll({ orderBy: ['vibe_name asc'] })
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setVenues(result.data ?? [])
    } catch (caughtError) {
      setVenues([])
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load venues')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refetch()
  }, [refetch])

  const create = useCallback(async (record: Omit<Vibe_venuesBase, 'vibe_venueid'>) => {
    const result = await Vibe_venuesService.create(record)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const update = useCallback(async (id: string, fields: Partial<Omit<Vibe_venuesBase, 'vibe_venueid'>>) => {
    const result = await Vibe_venuesService.update(id, fields)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const remove = useCallback(async (id: string) => {
    await Vibe_venuesService.delete(id)
    await refetch()
  }, [refetch])

  return { venues, isLoading, error, refetch, create, update, remove }
}

export function useVenue(id: string | undefined) {
  const [venue, setVenue] = useState<Vibe_venues | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    if (!id) {
      setVenue(null)
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = await Vibe_venuesService.get(id)
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setVenue(result.data ?? null)
    } catch (caughtError) {
      setVenue(null)
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load venue')
    } finally {
      setIsLoading(false)
    }
  }, [id])

  useEffect(() => {
    void refetch()
  }, [refetch])

  return { venue, isLoading, error, refetch }
}
