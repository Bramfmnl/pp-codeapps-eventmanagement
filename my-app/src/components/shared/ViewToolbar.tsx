import { LayoutGrid, LayoutList, Settings2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import type { ColumnConfig, ViewMode } from '@/lib/viewConfig'
import { cn } from '@/lib/utils'

interface ViewToolbarProps {
  entityKey: string
  mode: ViewMode
  onModeChange: (mode: ViewMode) => void
  columns: ColumnConfig[]
  onColumnsChange: (columns: ColumnConfig[]) => void
}

export function ViewToolbar({ entityKey, mode, onModeChange, columns, onColumnsChange }: ViewToolbarProps) {
  const enabledCount = columns.filter((column) => column.enabled).length

  const toggleColumn = (key: string, enabled: boolean) => {
    onColumnsChange(columns.map((column) => (column.key === key ? { ...column, enabled } : column)))
  }

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-1 rounded-md border p-1">
        <Button
          type="button"
          variant={mode === 'grid' ? 'secondary' : 'ghost'}
          size="icon-sm"
          onClick={() => onModeChange('grid')}
          aria-label="Grid view"
        >
          <LayoutGrid className="size-4" />
        </Button>
        <Button
          type="button"
          variant={mode === 'list' ? 'secondary' : 'ghost'}
          size="icon-sm"
          onClick={() => onModeChange('list')}
          aria-label="List view"
        >
          <LayoutList className="size-4" />
        </Button>
      </div>

      <Popover>
        <PopoverTrigger asChild>
          <Button type="button" variant="outline" size="sm">
            <Settings2 className="size-4" />
            Columns
          </Button>
        </PopoverTrigger>
        <PopoverContent align="end" className="w-60 space-y-3">
          <div>
            <p className="font-medium">Visible columns</p>
            <p className="text-sm text-muted-foreground">Choose what appears in list view.</p>
          </div>
          <div className="space-y-2">
            {columns.map((column) => {
              const checkboxId = `${entityKey}-${column.key}`
              const disableToggle = column.enabled && enabledCount === 1

              return (
                <div key={column.key} className="flex items-center gap-2">
                  <Checkbox
                    id={checkboxId}
                    checked={column.enabled}
                    disabled={disableToggle}
                    onChange={(event) => toggleColumn(column.key, event.currentTarget.checked)}
                  />
                  <Label
                    htmlFor={checkboxId}
                    className={cn('cursor-pointer font-normal', disableToggle && 'cursor-not-allowed opacity-70')}
                  >
                    {column.label}
                  </Label>
                </div>
              )
            })}
          </div>
        </PopoverContent>
      </Popover>
    </div>
  )
}
