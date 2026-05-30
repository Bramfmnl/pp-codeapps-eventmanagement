import { useCallback, useEffect, useState } from 'react'
import { Vibe_registrationsService, Vibe_sessionattendancesService } from '@/generated'
import type { Vibe_registrations } from '@/generated/models/Vibe_registrationsModel'
import type { Vibe_sessionattendances } from '@/generated/models/Vibe_sessionattendancesModel'

export function useContactActivity(contactId?: string) {
  const [registrations, setRegistrations] = useState<Vibe_registrations[]>([])
  const [sessionAttendances, setSessionAttendances] = useState<Vibe_sessionattendances[]>([])
  const [isLoading, setIsLoading] = useState(Boolean(contactId))
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    if (!contactId) {
      setRegistrations([])
      setSessionAttendances([])
      setIsLoading(false)
      setError(null)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const [regResult, attResult] = await Promise.all([
        Vibe_registrationsService.getAll({
          filter: `_vibe_contact_value eq '${contactId}'`,
          orderBy: ['vibe_registration_date desc'],
        }),
        Vibe_sessionattendancesService.getAll({
          filter: `_vibe_contact_value eq '${contactId}'`,
          orderBy: ['createdon desc'],
        }),
      ])

      if (!regResult.success) throw new Error('Failed to load registrations')
      if (!attResult.success) throw new Error('Failed to load session attendances')

      setRegistrations(regResult.data ?? [])
      setSessionAttendances(attResult.data ?? [])
    } catch (caughtError) {
      setRegistrations([])
      setSessionAttendances([])
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load activity')
    } finally {
      setIsLoading(false)
    }
  }, [contactId])

  useEffect(() => {
    void refetch()
  }, [refetch])

  const counts = {
    totalRegistrations: registrations.length,
    checkedInRegistrations: registrations.filter((registration) => registration.vibe_checked_in_on).length,
    totalSessionAttendances: sessionAttendances.length,
    checkedInSessionAttendances: sessionAttendances.filter((attendance) => attendance.vibe_checked_in_on).length,
  }

  return { registrations, sessionAttendances, counts, isLoading, error, refetch }
}
