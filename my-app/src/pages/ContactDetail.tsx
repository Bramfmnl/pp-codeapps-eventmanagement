import { ArrowLeft, Briefcase, Mail, Phone } from 'lucide-react'
import { useNavigate, useParams } from 'react-router-dom'
import { PageTransition } from '@/components/shared/PageTransition'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useContact } from '@/hooks/useContacts'

export function ContactDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { contact, isLoading } = useContact(id)

  if (isLoading) {
    return (
      <PageTransition>
        <Skeleton className="h-96" />
      </PageTransition>
    )
  }

  if (!contact) {
    return (
      <PageTransition>
        <p className="text-muted-foreground">Contact not found.</p>
      </PageTransition>
    )
  }

  const displayName = contact.fullname ?? `${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim()
  const initials = ((contact.firstname?.[0] ?? '') + (contact.lastname?.[0] ?? '')).toUpperCase() || 'C'

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="size-4" />
          </Button>
          <h1 className="text-2xl font-bold">Contact Detail</h1>
        </div>

        <div className="flex items-center gap-4">
          <Avatar className="size-16">
            <AvatarImage src={contact.entityimage_url} />
            <AvatarFallback className="text-lg">{initials}</AvatarFallback>
          </Avatar>
          <div>
            <p className="text-xl font-semibold">{displayName}</p>
            {contact.jobtitle && <p className="text-muted-foreground">{contact.jobtitle}</p>}
            {contact.company && <p className="text-sm text-muted-foreground">{contact.company}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {contact.emailaddress1 && (
            <div className="flex items-center gap-2 text-sm">
              <Mail className="size-4 shrink-0 text-muted-foreground" />
              <a href={`mailto:${contact.emailaddress1}`} className="text-primary hover:underline">
                {contact.emailaddress1}
              </a>
            </div>
          )}
          {contact.telephone1 && (
            <div className="flex items-center gap-2 text-sm">
              <Phone className="size-4 shrink-0 text-muted-foreground" />
              <a href={`tel:${contact.telephone1}`} className="hover:underline">
                {contact.telephone1}
              </a>
            </div>
          )}
          {contact.company && (
            <div className="flex items-center gap-2 text-sm">
              <Briefcase className="size-4 shrink-0 text-muted-foreground" />
              <span>{contact.company}</span>
            </div>
          )}
        </div>
      </div>
    </PageTransition>
  )
}
