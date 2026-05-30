import { CheckCircle2, UserCheck } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { Vibe_sessions } from '@/generated/models/Vibe_sessionsModel'
import { useSessionAttendance } from '@/hooks/useSessionAttendance'

interface AttendanceButtonProps {
  session: Vibe_sessions
  contactId?: string
}

export function AttendanceButton({ session, contactId }: AttendanceButtonProps) {
  const { attendances, create } = useSessionAttendance(session.vibe_sessionid)
  const [isLoading, setIsLoading] = useState(false)

  const alreadyAttending = contactId
    ? attendances.some((attendance) => attendance._vibe_contact_value === contactId)
    : false

  const handleAttend = async () => {
    if (!contactId) {
      toast.error('No contact selected')
      return
    }

    setIsLoading(true)
    try {
      const result = await create({
        vibe_name: `Attendance - ${session.vibe_name ?? ''}`,
        'vibe_session@odata.bind': `/vibe_sessions(${session.vibe_sessionid})`,
        'vibe_contact@odata.bind': `/contacts(${contactId})`,
      } as unknown as Parameters<typeof create>[0])

      if (!result.success) {
        const message = typeof result.error === 'string'
          ? result.error
          : result.error instanceof Error
            ? result.error.message
            : 'Failed to record attendance'
        throw new Error(message)
      }

      toast.success('Attendance recorded!')
    } catch (caughtError) {
      toast.error(caughtError instanceof Error ? caughtError.message : 'Failed to record attendance')
    } finally {
      setIsLoading(false)
    }
  }

  if (alreadyAttending) {
    return (
      <Button variant="secondary" disabled>
        <CheckCircle2 className="mr-2 size-4" /> Already Attending
      </Button>
    )
  }

  return (
    <Button onClick={handleAttend} disabled={isLoading} variant="outline">
      <UserCheck className="mr-2 size-4" />
      {isLoading ? 'Recording…' : 'Attend Session'}
    </Button>
  )
}
