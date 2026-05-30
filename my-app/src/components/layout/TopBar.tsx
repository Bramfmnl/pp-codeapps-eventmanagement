import { Menu, Search } from 'lucide-react'
import { useEffect } from 'react'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { useContacts } from '@/hooks/useContacts'
import { Breadcrumbs } from './Breadcrumbs'
import { ThemeToggle } from './ThemeToggle'

interface TopBarProps {
  onSearchOpen: () => void
  onMenuOpen?: () => void
}

function getInitials(name?: string) {
  if (!name) {
    return 'EM'
  }

  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function TopBar({ onSearchOpen, onMenuOpen }: TopBarProps) {
  const { contacts } = useContacts()
  const currentUser = contacts[0]

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        onSearchOpen()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onSearchOpen])

  return (
    <header className="flex h-14 items-center justify-between border-b bg-background px-4">
      <div className="flex min-w-0 items-center">
        {onMenuOpen && (
          <button
            type="button"
            className="mr-2 rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
            onClick={onMenuOpen}
            aria-label="Open menu"
          >
            <Menu className="size-5" />
          </button>
        )}
        <Breadcrumbs />
      </div>
      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" className="gap-2 text-muted-foreground" onClick={onSearchOpen}>
          <Search className="size-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden rounded border bg-muted px-1.5 py-0.5 text-[10px] font-medium sm:inline-flex">
            ⌘K
          </kbd>
        </Button>
        <ThemeToggle />
        <Avatar className="size-8">
          <AvatarFallback>{getInitials(currentUser?.fullname)}</AvatarFallback>
        </Avatar>
      </div>
    </header>
  )
}
