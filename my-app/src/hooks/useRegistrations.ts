import { useCallback, useEffect, useState } from 'react'
import type { IOperationResult } from '@microsoft/power-apps/data'
import { Vibe_eventsService, Vibe_registrationsService } from '@/generated'
import type { Vibe_registrations, Vibe_registrationsBase } from '@/generated/models/Vibe_registrationsModel'

function getOperationError(result: { success: boolean; error?: unknown }): string {
  if (typeof result.error === 'string') {
    return result.error
  }

  if (result.error instanceof Error) {
    return result.error.message
  }

  return 'The operation failed.'
}

export function useRegistrations(eventId?: string) {
  const [registrations, setRegistrations] = useState<Vibe_registrations[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const options = eventId
        ? { filter: `_vibe_event_value eq '${eventId}'`, orderBy: ['createdon desc'] }
        : { orderBy: ['createdon desc'] }
      const result = await Vibe_registrationsService.getAll(options)
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setRegistrations(result.data ?? [])
    } catch (caughtError) {
      setRegistrations([])
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load registrations')
    } finally {
      setIsLoading(false)
    }
  }, [eventId])

  useEffect(() => {
    void refetch()
  }, [refetch])

  const byEventId = useCallback(async (eventRecordId: string): Promise<Vibe_registrations[]> => {
    const result = await Vibe_registrationsService.getAll({
      filter: `_vibe_event_value eq '${eventRecordId}'`,
    })

    if (!result.success) {
      throw new Error(getOperationError(result))
    }

    return result.data ?? []
  }, [])

  const create = useCallback(async (record: Omit<Vibe_registrationsBase, 'vibe_registrationid'>): Promise<IOperationResult<Vibe_registrations>> => {
    const boundEvent = (record as Record<string, unknown>)['vibe_event@odata.bind'] as string | undefined
    if (boundEvent) {
      const eventIdMatch = boundEvent.match(/\(([^)]+)\)/)
      const relatedEventId = eventIdMatch?.[1]

      if (relatedEventId) {
        const eventResult = await Vibe_eventsService.get(relatedEventId)
        if (!eventResult.success) {
          throw new Error(getOperationError(eventResult))
        }

        const event = eventResult.data
        if (event?.vibe_max_attendees) {
          const existingRegistrations = await byEventId(relatedEventId)
          if (existingRegistrations.length >= event.vibe_max_attendees) {
            throw new Error(`Event has reached its maximum capacity of ${event.vibe_max_attendees} attendees.`)
          }
        }
      }
    }

    const result = await Vibe_registrationsService.create(record)
    if (result.success) {
      await refetch()
    }
    return result
  }, [byEventId, refetch])

  const update = useCallback(async (id: string, fields: Partial<Omit<Vibe_registrationsBase, 'vibe_registrationid'>>): Promise<IOperationResult<Vibe_registrations>> => {
    const result = await Vibe_registrationsService.update(id, fields)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const remove = useCallback(async (id: string): Promise<void> => {
    await Vibe_registrationsService.delete(id)
    await refetch()
  }, [refetch])

  const checkIn = useCallback(async (id: string): Promise<IOperationResult<Vibe_registrations>> => {
    const result = await Vibe_registrationsService.update(id, {
      vibe_checked_in_on: new Date().toISOString(),
    })
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  return { registrations, isLoading, error, refetch, create, update, remove, checkIn, byEventId }
}
