/**
 * Domain-neutral primitives shared by the stamp and textile stock pages.
 * Anything specific to one department (labels, filters, master data) stays in
 * the respective stampStock/ / textileStock/ folder.
 */

export type MovementType = 'INBOUND' | 'OUTBOUND' | 'AUTO_DEDUCTION'

/**
 * Base classes for the plain inputs/selects used across the stock views —
 * same border/focus treatment as the ui `Input`, at toolbar height.
 */
export const stockInputClass =
  'h-8 rounded-lg border border-input bg-background px-2.5 text-sm transition-colors outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50'

export type SortDirection = 'asc' | 'desc'
export type SortState<K extends string> = { key: K; dir: SortDirection } | null

/** asc → desc → off cycle used by every sortable stock table. */
export function nextSortState<K extends string>(current: SortState<K>, key: K): SortState<K> {
  if (!current || current.key !== key) return { key, dir: 'asc' }
  if (current.dir === 'asc') return { key, dir: 'desc' }
  return null
}

export type StockStatus = {
  /** Solid chip colour, same family as the order/product status badges. */
  badgeClass: string
  /** Names it: the key of its word under `stock.state`. */
  state: 'out' | 'reorder' | 'atMinimum' | 'ok'
  rank: number
}

/**
 * Stock state shared by both domains: out of stock < below minimum < at
 * minimum < OK. Rank sorts "worst first". Ranks 0–1 are the warning states
 * (they tint their table row red, like the shortage rows on the orders page).
 */
export function stockStatus(stock: number | null | undefined, minimumStock: number | null | undefined): StockStatus {
  const stockValue = stock ?? 0
  const minimumValue = minimumStock ?? 0
  if (stockValue <= 0) return { badgeClass: 'bg-red-500', state: 'out', rank: 0 }
  if (stockValue < minimumValue) return { badgeClass: 'bg-red-500', state: 'reorder', rank: 1 }
  if (stockValue === minimumValue) return { badgeClass: 'bg-amber-500', state: 'atMinimum', rank: 2 }
  return { badgeClass: 'bg-emerald-500', state: 'ok', rank: 3 }
}

/** True for the states that should visually alarm (row tint, reorder list). */
export function isStockWarning(status: StockStatus): boolean {
  return status.rank <= 1
}

/** The chip colour of each movement type; its word is under `stock.movementType`. */
export const MOVEMENT_TYPE_CLASSES: Record<MovementType, string> = {
  INBOUND: 'bg-emerald-500',
  OUTBOUND: 'bg-gray-500',
  AUTO_DEDUCTION: 'bg-blue-500',
}

/** Reorder formula shared by both reorder lists: cover minimum + open demand. */
export function reorderQuantity(
  minimumStock: number | null | undefined,
  openQuantity: number,
  stock: number | null | undefined,
): number {
  return Math.max(0, (minimumStock ?? 0) + openQuantity - (stock ?? 0))
}
