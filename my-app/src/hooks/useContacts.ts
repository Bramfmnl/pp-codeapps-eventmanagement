import { useCallback, useEffect, useState } from 'react'
import type { IOperationResult } from '@microsoft/power-apps/data'
import { ContactsService } from '@/generated'
import type { Contacts, ContactsBase } from '@/generated/models/ContactsModel'

function getOperationError(result: { success: boolean; error?: unknown }): string {
  if (typeof result.error === 'string') {
    return result.error
  }

  if (result.error instanceof Error) {
    return result.error.message
  }

  return 'The operation failed.'
}

export function useContacts() {
  const [contacts, setContacts] = useState<Contacts[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    setIsLoading(true)
    setError(null)

    try {
      const result = await ContactsService.getAll({ orderBy: ['lastname asc', 'firstname asc'] })
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setContacts(result.data ?? [])
    } catch (caughtError) {
      setContacts([])
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load contacts')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void refetch()
  }, [refetch])

  const create = useCallback(async (record: Omit<ContactsBase, 'address1_addressid'>): Promise<IOperationResult<Contacts>> => {
    const result = await ContactsService.create(record)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const update = useCallback(async (id: string, fields: Partial<Omit<ContactsBase, 'address1_addressid'>>): Promise<IOperationResult<Contacts>> => {
    const result = await ContactsService.update(id, fields)
    if (result.success) {
      await refetch()
    }
    return result
  }, [refetch])

  const remove = useCallback(async (id: string): Promise<void> => {
    await ContactsService.delete(id)
    await refetch()
  }, [refetch])

  return { contacts, isLoading, error, refetch, create, update, remove }
}

export function useContact(id: string | undefined) {
  const [contact, setContact] = useState<Contacts | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refetch = useCallback(async () => {
    if (!id) {
      setContact(null)
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const result = await ContactsService.get(id)
      if (!result.success) {
        throw new Error(getOperationError(result))
      }

      setContact(result.data ?? null)
    } catch (caughtError) {
      setContact(null)
      setError(caughtError instanceof Error ? caughtError.message : 'Failed to load contact')
    } finally {
      setIsLoading(false)
    }
  }, [id])

  const update = useCallback(async (fields: Partial<Omit<ContactsBase, 'address1_addressid'>>) => {
    if (!id) return { success: false as const, error: 'No contact id' }
    const result = await ContactsService.update(id, fields)
    if (result.success) await refetch()
    return result
  }, [id, refetch])

  useEffect(() => {
    void refetch()
  }, [refetch])

  return { contact, isLoading, error, refetch, update }
}
