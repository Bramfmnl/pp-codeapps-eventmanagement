import { Plus, Search, Users } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { ContactCard } from '@/components/contacts/ContactCard'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageTransition } from '@/components/shared/PageTransition'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import type { ContactsBase } from '@/generated/models/ContactsModel'
import { useContacts } from '@/hooks/useContacts'

export function ContactsList() {
  const { contacts, isLoading, create } = useContacts()
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ firstname: '', lastname: '', email: '', phone: '' })

  const filtered = contacts.filter((contact) => {
    const name = contact.fullname ?? `${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim()
    return (
      !search ||
      name.toLowerCase().includes(search.toLowerCase()) ||
      (contact.emailaddress1 ?? '').toLowerCase().includes(search.toLowerCase())
    )
  })

  const handleCreate = async () => {
    if (!form.lastname.trim()) {
      toast.error('Last name is required')
      return
    }

    setSaving(true)
    try {
      const result = await create({
        firstname: form.firstname.trim() || undefined,
        lastname: form.lastname.trim(),
        emailaddress1: form.email.trim() || undefined,
        telephone1: form.phone.trim() || undefined,
      } as Omit<ContactsBase, 'address1_addressid'>)

      if (!result.success) {
        throw new Error('Failed to create contact')
      }

      toast.success('Contact created!')
      setAddOpen(false)
      setForm({ firstname: '', lastname: '', email: '', phone: '' })
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Failed to create contact')
    } finally {
      setSaving(false)
    }
  }

  return (
    <PageTransition>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Contacts</h1>
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="mr-2 size-4" /> Add Contact
          </Button>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute top-2.5 left-2.5 size-4 text-muted-foreground" />
          <Input
            placeholder="Search contacts..."
            className="pl-8"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </div>

        {isLoading ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[1, 2, 3, 4, 5, 6].map((index) => (
              <Skeleton key={index} className="h-32" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState icon={<Users className="size-10" />} title="No contacts found" />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((contact) => (
              <ContactCard key={contact.contactid} contact={contact} />
            ))}
          </div>
        )}
      </div>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>New Contact</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>First Name</Label>
                <Input
                  value={form.firstname}
                  onChange={(event) => setForm((prev) => ({ ...prev, firstname: event.target.value }))}
                  placeholder="John"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Last Name *</Label>
                <Input
                  value={form.lastname}
                  onChange={(event) => setForm((prev) => ({ ...prev, lastname: event.target.value }))}
                  placeholder="Doe"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input
                type="email"
                value={form.email}
                onChange={(event) => setForm((prev) => ({ ...prev, email: event.target.value }))}
                placeholder="john.doe@example.com"
              />
            </div>
            <div className="space-y-1.5">
              <Label>Phone</Label>
              <Input
                type="tel"
                value={form.phone}
                onChange={(event) => setForm((prev) => ({ ...prev, phone: event.target.value }))}
                placeholder="+32 ..."
              />
            </div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button onClick={handleCreate} disabled={!form.lastname.trim() || saving}>
                {saving ? 'Creating…' : 'Create'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </PageTransition>
  )
}
