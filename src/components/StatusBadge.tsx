import type { StatusMeta } from '../lib/statusLabels'
import { cn } from '../lib/utils'
import { Badge } from './ui/badge'

/**
 * Order and product statuses are separate systems with their own words and
 * colours — callers pass both resolved (`orderStatusLabel(t, order.status)` with
 * `ORDER_STATUS_META[order.status]`, and the same for a product).
 */
export function StatusBadge({ label, meta }: { label: string; meta: StatusMeta }) {
  return (
    <Badge className={cn('text-sm min-w-22', meta.color)}>
      {label}
    </Badge>
  )
}
