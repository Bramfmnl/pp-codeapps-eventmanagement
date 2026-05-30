import { ArrowLeft, Briefcase, Mail, Pencil, Phone } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { PageTransition } from '@/components/shared/PageTransition'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import type { ContactsBase } from '@/generated/models/ContactsModel'
import { useContact } from '@/hooks/useContacts'

interface ContactFormState {
  firstname: string
  lastname: string
  emailaddress1: string
  telephone1: string
  jobtitle: string
  company: string
}

const emptyForm = (): ContactFormState => ({
  firstname: '',
  lastname: '',
  emailaddress1: '',
  telephone1: '',
  jobtitle: '',
  company: '',
})

export function ContactDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { contact, isLoading, update } = useContact(id)
  const [editOpen, setEditOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState<ContactFormState>(emptyForm())

  const openEdit = () => {
    if (!contact) return

    setForm({
      firstname: contact.firstname ?? '',
      lastname: contact.lastname ?? '',
      emailaddress1: contact.emailaddress1 ?? '',
      telephone1: contact.telephone1 ?? '',
      jobtitle: contact.jobtitle ?? '',
      company: contact.company ?? '',
    })
    setEditOpen(true)
  }

  const handleSave = async () => {
    if (!form.lastname.trim()) {
      toast.error('Last name is required')
      return
    }

    setSaving(true)
    try {
      const result = await update({
        firstname: form.firstname.trim() || undefined,
        lastname: form.lastname.trim(),
        emailaddress1: form.emailaddress1.trim() || undefined,
        telephone1: form.telephone1.trim() || undefined,
        jobtitle: form.jobtitle.trim() || undefined,
        company: form.company.trim() || undefined,
      } as Partial<Omit<ContactsBase, 'address1_addressid'>>)

      if (!result.success) {
        const message = typeof result.error === 'string' ? result.error : result.error instanceof Error ? result.error.message : 'Update failed'
        throw new Error(message)
      }

      toast.success('Contact updated')
      setEditOpen(false)
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to update contact')
    } finally {
      setSaving(false)
    }
  }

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
          <div className="flex flex-1 items-center justify-between gap-4">
            <h1 className="text-2xl font-bold">Contact Detail</h1>
            <Button variant="outline" size="sm" onClick={openEdit}>
              <Pencil className="mr-2 size-4" /> Edit
            </Button>
          </div>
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

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Contact</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contact-firstname">First Name</Label>
                <Input
                  id="contact-firstname"
                  value={form.firstname}
                  onChange={(event) => setForm((prev) => ({ ...prev, firstname: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-lastname">Last Name *</Label>
                <Input
                  id="contact-lastname"
                  value={form.lastname}
                  onChange={(event) => setForm((prev) => ({ ...prev, lastname: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contact-email">Email</Label>
                <Input
                  id="contact-email"
                  type="email"
                  value={form.emailaddress1}
                  onChange={(event) => setForm((prev) => ({ ...prev, emailaddress1: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-phone">Phone</Label>
                <Input
                  id="contact-phone"
                  value={form.telephone1}
                  onChange={(event) => setForm((prev) => ({ ...prev, telephone1: event.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="contact-jobtitle">Job Title</Label>
                <Input
                  id="contact-jobtitle"
                  value={form.jobtitle}
                  onChange={(event) => setForm((prev) => ({ ...prev, jobtitle: event.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-company">Company</Label>
                <Input
                  id="contact-company"
                  value={form.company}
                  onChange={(event) => setForm((prev) => ({ ...prev, company: event.target.value }))}
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                Cancel
              </Button>
              <Button disabled={!form.lastname.trim() || saving} onClick={handleSave}>
                {saving ? 'Saving…' : 'Save Changes'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageTransition>
  )
}
