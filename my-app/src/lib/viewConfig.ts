export type ViewMode = 'grid' | 'list'

export interface ColumnConfig {
  key: string
  label: string
  enabled: boolean
}

export interface ViewConfig {
  mode: ViewMode
  columns: string[]
}

const STORAGE_KEY = 'vibe-view-config'

export function getViewConfig(entityKey: string, defaultMode: ViewMode, defaultColumns: string[]): ViewConfig {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}-${entityKey}`)
    if (raw) {
      const parsed = JSON.parse(raw) as ViewConfig
      return { mode: parsed.mode ?? defaultMode, columns: parsed.columns ?? defaultColumns }
    }
  } catch {
    // Ignore storage errors
  }

  return { mode: defaultMode, columns: defaultColumns }
}

export function saveViewConfig(entityKey: string, config: ViewConfig): void {
  try {
    localStorage.setItem(`${STORAGE_KEY}-${entityKey}`, JSON.stringify(config))
  } catch {
    // Ignore storage errors
  }
}
