import { Badge } from '@/components/ui/badge'
import { categoryColors, categoryLabels } from '@/lib/utils'

interface CategoryBadgeProps {
  value?: number
  label?: string
}

export function CategoryBadge({ value, label }: CategoryBadgeProps) {
  const resolvedLabel = label ?? (value !== undefined ? categoryLabels[value] : undefined) ?? 'Unknown'
  const colorClass = categoryColors[resolvedLabel] ?? 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200'

  return (
    <Badge variant="secondary" className={colorClass}>
      {resolvedLabel}
    </Badge>
  )
}
