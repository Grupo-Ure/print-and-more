import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import { useWording } from '../../i18n/useWording'
import { MOVEMENT_TYPE_CLASSES, type MovementType, type StockStatus } from './stockShared'

/**
 * Solid colour chips for the stock pages, visually the same family as the
 * order/product `StatusBadge` (solid `bg-*-500`, fixed minimum width).
 */
function StockChip({ badgeClass, label }: { badgeClass: string; label: string }) {
  return <Badge className={cn('min-w-21 justify-center text-sm', badgeClass)}>{label}</Badge>
}

/** Stock-state chip (Out of stock / Reorder / At minimum / OK). */
export function StockStatusBadge({ status }: { status: StockStatus }) {
  const { t } = useWording()
  return <StockChip badgeClass={status.badgeClass} label={t(`stock.state.${status.state}`)} />
}

/** Movement-type chip (Stock in / Stock out / Auto stock-out). */
export function MovementTypeBadge({ type }: { type: MovementType }) {
  const { t } = useWording()
  return <StockChip badgeClass={MOVEMENT_TYPE_CLASSES[type]} label={t(`stock.movementType.${type}`)} />
}

/** Neutral metadata chip (Default / Inactive) in the same solid style. */
export function NeutralChip({ label }: { label: string }) {
  return <Badge className="bg-gray-500">{label}</Badge>
}
