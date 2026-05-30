import { useCallback, useEffect, useState } from 'react'
import type { IOperationResult } from '@microsoft/power-apps/data'
import { Vibe_sessionsService } from '@/generated'
import type { Vibe_sessions, Vibe_sessionsBase } from '@/generated/models/Vibe_sessionsModel'

function getOperationError(result: { success: boolean; error?: unknown }): string {
  if (typeof result.error === 'string') {
    return result.error
  }

  if (result.error instanceof Error) {
    return result.error.message
  }

  return 'The operation failed.'
}

export function useSessions(eventId?: string) {
  const [sessions, setSessions] = useState<Vibe_sessions[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const options = eventId
        ? { filter: `_vibe_event_value eq '${eventId}'`, orderBy: ['vibe_start_time asc'] }
        : { orderBy: ['vibe_start_time asc'] }
      const result = await Vibe_sessionsService.getAll(options)
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setSessions(result.data ?? [])
    } catch (caughtError) {
      setSessions([])
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load sessions')
    } finally {
      setIsLoading(false)
    }
  }, [eventId])

  useEffect(() => {
    void refetch()
  }, [refetch])

  const create = useCallback(async (record: Omit<Vibe_sessionsBase, 'vibe_sessionid'>): Promise<IOperationResult<Vibe_sessions>> => {
    const result = await Vibe_sessionsService.create(record)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const update = useCallback(async (id: string, fields: Partial<Omit<Vibe_sessionsBase, 'vibe_sessionid'>>): Promise<IOperationResult<Vibe_sessions>> => {
    const result = await Vibe_sessionsService.update(id, fields)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const remove = useCallback(async (id: string): Promise<void> => {
    await Vibe_sessionsService.delete(id)
    await refetch()
  }, [refetch])

  return { sessions, isLoading, error, refetch, create, update, remove }
}

export function useSession(id: string | undefined) {
  const [session, setSession] = useState<Vibe_sessions | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    if (!id) {
      setSession(null)
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = await Vibe_sessionsService.get(id)
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setSession(result.data ?? null)
    } catch (caughtError) {
      setSession(null)
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load session')
    } finally {
      setIsLoading(false)
    }
  }, [id])

  const update = useCallback(async (fields: Partial<Omit<Vibe_sessionsBase, 'vibe_sessionid'>>) => {
    if (!id) return { success: false as const, error: 'No session id' }
    const result = await Vibe_sessionsService.update(id, fields)
    if (result.success) await refetch()
    return result
  }, [id, refetch])

  useEffect(() => {
    void refetch()
  }, [refetch])

  return { session, isLoading, error, refetch, update }
}
