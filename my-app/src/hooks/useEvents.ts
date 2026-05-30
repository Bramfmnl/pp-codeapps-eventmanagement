import { useCallback, useEffect, useState } from 'react'
import type { IOperationResult } from '@microsoft/power-apps/data'
import { Vibe_eventsService } from '@/generated'
import type { Vibe_events, Vibe_eventsBase } from '@/generated/models/Vibe_eventsModel'

interface UseEventsReturn {
  events: Vibe_events[]
  isLoading: boolean
  error: string | null
  refetch: () => Promise<void>
  create: (record: Omit<Vibe_eventsBase, 'vibe_eventid'>) => Promise<IOperationResult<Vibe_events>>
  update: (id: string, fields: Partial<Omit<Vibe_eventsBase, 'vibe_eventid'>>) => Promise<IOperationResult<Vibe_events>>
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

export function useEvents(): UseEventsReturn {
  const [events, setEvents] = useState<Vibe_events[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const result = await Vibe_eventsService.getAll({ orderBy: ['vibe_start_date asc'] })
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setEvents(result.data ?? [])
    } catch (caughtError) {
      setEvents([])
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load events')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refetch()
  }, [refetch])

  const create = useCallback(async (record: Omit<Vibe_eventsBase, 'vibe_eventid'>) => {
    const result = await Vibe_eventsService.create(record)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const update = useCallback(async (id: string, fields: Partial<Omit<Vibe_eventsBase, 'vibe_eventid'>>) => {
    const result = await Vibe_eventsService.update(id, fields)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const remove = useCallback(async (id: string) => {
    await Vibe_eventsService.delete(id)
    await refetch()
  }, [refetch])

  return { events, isLoading, error, refetch, create, update, remove }
}

export function useEvent(id: string | undefined) {
  const [event, setEvent] = useState<Vibe_events | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    if (!id) {
      setEvent(null)
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = await Vibe_eventsService.get(id)
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setEvent(result.data ?? null)
    } catch (caughtError) {
      setEvent(null)
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load event')
    } finally {
      setIsLoading(false)
    }
  }, [id])

  useEffect(() => {
    void refetch()
  }, [refetch])

  return { event, isLoading, error, refetch }
}
