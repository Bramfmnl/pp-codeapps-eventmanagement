import { Plus, Search, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { ContactCard } from '@/components/contacts/ContactCard'
import { EmptyState } from '@/components/shared/EmptyState'
import { PageTransition } from '@/components/shared/PageTransition'
import { ViewToolbar } from '@/components/shared/ViewToolbar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import type { ContactsBase } from '@/generated/models/ContactsModel'
import { useContacts } from '@/hooks/useContacts'
import { useRegistrations } from '@/hooks/useRegistrations'
import { useViewConfig } from '@/hooks/useViewConfig'

const availableColumns = [
  { key: 'fullname', label: 'Full Name' },
  { key: 'email', label: 'Email' },
  { key: 'phone', label: 'Phone' },
  { key: 'jobtitle', label: 'Job Title' },
  { key: 'company', label: 'Company' },
  { key: 'registrations', label: 'Regs' },
  { key: 'checkedin', label: 'Checked In' },
]

export function ContactsList() {
  const navigate = useNavigate()
  const { contacts, isLoading, create } = useContacts()
  const { registrations } = useRegistrations()
  const [search, setSearch] = useState('')
  const [addOpen, setAddOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({ firstname: '', lastname: '', email: '', phone: '' })
  const { mode, columns, handleModeChange, handleColumnsChange } = useViewConfig('contacts', 'grid', availableColumns)

  const regCounts = useMemo(() => {
    const map = new Map<string, { total: number; checkedIn: number }>()

    for (const registration of registrations) {
      if (registration._vibe_contact_value) {
        const existing = map.get(registration._vibe_contact_value) ?? { total: 0, checkedIn: 0 }
        map.set(registration._vibe_contact_value, {
          total: existing.total + 1,
          checkedIn: existing.checkedIn + (registration.vibe_checked_in_on ? 1 : 0),
        })
      }
    }

    return map
  }, [registrations])

  const filtered = useMemo(() => {
    const normalizedSearch = search.toLowerCase()

    return contacts.filter((contact) => {
      if (!normalizedSearch) return true

      const name = contact.fullname ?? `${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim()

      return [name, contact.emailaddress1, contact.telephone1, contact.jobtitle, contact.company]
        .some((value) => (value ?? '').toLowerCase().includes(normalizedSearch))
    })
  }, [contacts, search])

  const enabledColumns = new Set(columns.filter((column) => column.enabled).map((column) => column.key))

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
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h1 className="text-2xl font-bold">Contacts</h1>
          <div className="flex flex-wrap items-center gap-2">
            <ViewToolbar
              entityKey="contacts"
              mode={mode}
              onModeChange={handleModeChange}
              columns={columns}
              onColumnsChange={(nextColumns) => handleColumnsChange(nextColumns.filter((column) => column.enabled).map((column) => column.key))}
            />
            <Button onClick={() => setAddOpen(true)}>
              <Plus className="mr-2 size-4" /> Add Contact
            </Button>
          </div>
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
        ) : mode === 'grid' ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((contact) => {
              const counts = contact.contactid ? regCounts.get(contact.contactid) : undefined

              return (
                <ContactCard
                  key={contact.contactid}
                  contact={contact}
                  regCount={counts?.total}
                  checkedInCount={counts?.checkedIn}
                />
              )
            })}
          </div>
        ) : (
          <div className="rounded-lg border">
            <Table>
              <TableHeader className="bg-muted/50">
                <TableRow>
                  {enabledColumns.has('fullname') && <TableHead className="px-4">Full Name</TableHead>}
                  {enabledColumns.has('email') && <TableHead className="px-4">Email</TableHead>}
                  {enabledColumns.has('phone') && <TableHead className="px-4">Phone</TableHead>}
                  {enabledColumns.has('jobtitle') && <TableHead className="px-4">Job Title</TableHead>}
                  {enabledColumns.has('company') && <TableHead className="px-4">Company</TableHead>}
                  {enabledColumns.has('registrations') && <TableHead className="px-4">Regs</TableHead>}
                  {enabledColumns.has('checkedin') && <TableHead className="px-4">Checked In</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((contact) => {
                  const displayName = contact.fullname ?? (`${contact.firstname ?? ''} ${contact.lastname ?? ''}`.trim() || 'Unnamed Contact')
                  const counts = contact.contactid ? regCounts.get(contact.contactid) : undefined

                  return (
                    <TableRow
                      key={contact.contactid}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => navigate(`/contacts/${contact.contactid}`)}
                    >
                      {enabledColumns.has('fullname') && <TableCell className="px-4 font-medium">{displayName}</TableCell>}
                      {enabledColumns.has('email') && <TableCell className="px-4">{contact.emailaddress1 ?? '—'}</TableCell>}
                      {enabledColumns.has('phone') && <TableCell className="px-4">{contact.telephone1 ?? '—'}</TableCell>}
                      {enabledColumns.has('jobtitle') && <TableCell className="px-4">{contact.jobtitle ?? '—'}</TableCell>}
                      {enabledColumns.has('company') && <TableCell className="px-4">{contact.company ?? '—'}</TableCell>}
                      {enabledColumns.has('registrations') && <TableCell className="px-4">{counts?.total ?? 0}</TableCell>}
                      {enabledColumns.has('checkedin') && <TableCell className="px-4">{counts?.checkedIn ?? 0}</TableCell>}
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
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
