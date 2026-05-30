import { CheckCircle2, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import type { Vibe_events } from '@/generated/models/Vibe_eventsModel'
import { useRegistrations } from '@/hooks/useRegistrations'

interface RegistrationButtonProps {
  event: Vibe_events
  contactId?: string
}

export function RegistrationButton({ event, contactId }: RegistrationButtonProps) {
  const { registrations, create } = useRegistrations(event.vibe_eventid)
  const [isLoading, setIsLoading] = useState(false)

  const alreadyRegistered = contactId
    ? registrations.some((registration) => registration._vibe_contact_value === contactId)
    : false

  const handleRegister = async () => {
    if (!contactId) {
      toast.error('No contact selected')
      return
    }

    setIsLoading(true)
    try {
      const result = await create({
        vibe_name: `Registration - ${event.vibe_name ?? ''}`,
        vibe_registration_date: new Date().toISOString(),
        'vibe_Event@odata.bind': `/vibe_events(${event.vibe_eventid})`,
        'vibe_Contact@odata.bind': `/contacts(${contactId})`,
      } as Parameters<typeof create>[0])

      if (!result.success) {
        const message = typeof result.error === 'string'
          ? result.error
          : result.error instanceof Error
            ? result.error.message
            : 'Registration failed'
        throw new Error(message)
      }

      toast.success('Registered successfully!')
    } catch (caughtError) {
      toast.error(caughtError instanceof Error ? caughtError.message : 'Registration failed')
    } finally {
      setIsLoading(false)
    }
  }

  if (alreadyRegistered) {
    return (
      <Button variant="secondary" disabled>
        <CheckCircle2 className="mr-2 size-4" /> Already Registered
      </Button>
    )
  }

  return (
    <Button onClick={handleRegister} disabled={isLoading}>
      <UserPlus className="mr-2 size-4" />
      {isLoading ? 'Registering…' : 'Register'}
    </Button>
  )
}
