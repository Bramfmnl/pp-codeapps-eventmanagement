import { Briefcase, Mail, Phone } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import type { Contacts } from '@/generated/models/ContactsModel'

interface ContactCardProps {
  contact: Contacts
  regCount?: number
  checkedInCount?: number
}

export function ContactCard({ contact, regCount, checkedInCount }: ContactCardProps) {
  const displayName = contact.fullname ?? `${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim()
  const initials = ((contact.firstname?.[0] ?? '') + (contact.lastname?.[0] ?? '')).toUpperCase() || 'C'

  return (
    <Link to={`/contacts/${contact.contactid}`}>
      <Card className="h-full cursor-pointer transition-shadow hover:shadow-md">
        <CardHeader className="pb-2">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarImage src={contact.entityimage_url} />
              <AvatarFallback>{initials}</AvatarFallback>
            </Avatar>
            <div>
              <p className="leading-tight font-medium">{displayName}</p>
              {contact.jobtitle && <p className="text-xs text-muted-foreground">{contact.jobtitle}</p>}
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-1.5 text-sm text-muted-foreground">
          {contact.emailaddress1 && (
            <div className="flex items-center gap-1.5">
              <Mail className="size-3.5 shrink-0" />
              <span className="truncate">{contact.emailaddress1}</span>
            </div>
          )}
          {contact.telephone1 && (
            <div className="flex items-center gap-1.5">
              <Phone className="size-3.5 shrink-0" />
              <span>{contact.telephone1}</span>
            </div>
          )}
          {contact.company && (
            <div className="flex items-center gap-1.5">
              <Briefcase className="size-3.5 shrink-0" />
              <span className="truncate">{contact.company}</span>
            </div>
          )}
          {regCount && regCount > 0 && (
            <div className="pt-2">
              <Badge variant="secondary" className="max-w-full text-xs font-normal">
                <span className="truncate">🎟 {regCount} registrations · ✓ {checkedInCount ?? 0} checked in</span>
              </Badge>
            </div>
          )}
        </CardContent>
      </Card>
    </Link>
  )
}
