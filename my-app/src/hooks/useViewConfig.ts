import { useState } from 'react'
import { getViewConfig, saveViewConfig, type ViewMode } from '@/lib/viewConfig'

interface AvailableColumn {
  key: string
  label: string
}

export function useViewConfig(entityKey: string, defaultMode: ViewMode, availableColumns: AvailableColumn[]) {
  const defaultCols = availableColumns.map((column) => column.key)
  const stored = getViewConfig(entityKey, defaultMode, defaultCols)

  const [mode, setMode] = useState<ViewMode>(stored.mode)
  const [enabledColumns, setEnabledColumns] = useState<string[]>(stored.columns)

  const handleModeChange = (newMode: ViewMode) => {
    setMode(newMode)
    saveViewConfig(entityKey, { mode: newMode, columns: enabledColumns })
  }

  const handleColumnsChange = (newCols: string[]) => {
    setEnabledColumns(newCols)
    saveViewConfig(entityKey, { mode, columns: newCols })
  }

  const columns = availableColumns.map((column) => ({
    ...column,
    enabled: enabledColumns.includes(column.key),
  }))

  return { mode, columns, handleModeChange, handleColumnsChange }
}
