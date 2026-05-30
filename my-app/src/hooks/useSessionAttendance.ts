import { useCallback, useEffect, useState } from 'react'
import type { IOperationResult } from '@microsoft/power-apps/data'
import { Vibe_sessionattendancesService } from '@/generated'
import type { Vibe_sessionattendances, Vibe_sessionattendancesBase } from '@/generated/models/Vibe_sessionattendancesModel'

function getOperationError(result: { success: boolean; error?: unknown }): string {
  if (typeof result.error === 'string') {
    return result.error
  }

  if (result.error instanceof Error) {
    return result.error.message
  }

  return 'The operation failed.'
}

export function useSessionAttendance(sessionId?: string) {
  const [attendances, setAttendances] = useState<Vibe_sessionattendances[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const options = sessionId
        ? { filter: `_vibe_session_value eq '${sessionId}'`, orderBy: ['createdon desc'] }
        : { orderBy: ['createdon desc'] }
      const result = await Vibe_sessionattendancesService.getAll(options)
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setAttendances(result.data ?? [])
    } catch (caughtError) {
      setAttendances([])
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load attendances')
    } finally {
      setIsLoading(false)
    }
  }, [sessionId])

  useEffect(() => {
    void refetch()
  }, [refetch])

  const bySessionId = useCallback(async (sessionRecordId: string): Promise<Vibe_sessionattendances[]> => {
    const result = await Vibe_sessionattendancesService.getAll({
      filter: `_vibe_session_value eq '${sessionRecordId}'`,
    })

    if (!result.success) {
      throw new Error(getOperationError(result))
    }

    return result.data ?? []
  }, [])

  const create = useCallback(async (record: Omit<Vibe_sessionattendancesBase, 'vibe_sessionattendanceid'>): Promise<IOperationResult<Vibe_sessionattendances>> => {
    const result = await Vibe_sessionattendancesService.create(record)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const update = useCallback(async (id: string, fields: Partial<Omit<Vibe_sessionattendancesBase, 'vibe_sessionattendanceid'>>): Promise<IOperationResult<Vibe_sessionattendances>> => {
    const result = await Vibe_sessionattendancesService.update(id, fields)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const remove = useCallback(async (id: string): Promise<void> => {
    await Vibe_sessionattendancesService.delete(id)
    await refetch()
  }, [refetch])

  const checkIn = useCallback(async (id: string): Promise<IOperationResult<Vibe_sessionattendances>> => {
    const result = await Vibe_sessionattendancesService.update(id, {
      vibe_checked_in_on: new Date().toISOString(),
    })
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  return { attendances, isLoading, error, refetch, create, update, remove, checkIn, bySessionId }
}
