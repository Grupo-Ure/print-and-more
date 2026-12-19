import { useState } from 'react'
import { useWording } from '../../i18n/useWording'
import { describeFailure } from '../../lib/failureMessage'

/** `sample_stock` (textile only) floors outbound bookings: samples can't be sold. */
export type BookingItem = { id: string; stock: number | null; sample_stock?: number | null }

export type StockBooking = {
  quantityFor: (itemId: string) => string
  setQuantity: (itemId: string, rawValue: string) => void
  errorFor: (itemId: string) => string | null
  busyId: string | null
  /** Validated quantity for an item, or null while the input is invalid. */
  parsedQuantity: (itemId: string) => number | null
  book: (item: BookingItem, type: 'INBOUND' | 'OUTBOUND') => Promise<void>
}

/**
 * Per-row booking state (quantity input, validation, busy flag, error) shared
 * by the stamp and textile stock tables. `performBooking` sends the booking;
 * the database computes the new stock and refuses one past what is available,
 * which the check here only spares a round trip. On success the input is
 * cleared.
 */
export function useStockBooking(
  performBooking: (args: {
    itemId: string
    quantity: number
    type: 'INBOUND' | 'OUTBOUND'
  }) => Promise<void>,
): StockBooking {
  const { t } = useWording()
  const [quantities, setQuantities] = useState<Record<string, string>>({})
  const [errors, setErrors] = useState<Record<string, string | null>>({})
  const [busyId, setBusyId] = useState<string | null>(null)

  const quantityFor = (itemId: string): string => (quantities[itemId] ?? '').slice(0, 3)

  const parsedQuantity = (itemId: string): number | null => {
    const raw = quantityFor(itemId).trim()
    if (raw === '') return null
    const quantity = parseInt(raw, 10)
    return Number.isInteger(quantity) && quantity >= 1 ? quantity : null
  }

  const setQuantity = (itemId: string, rawValue: string): void => {
    const cleaned = rawValue.replace(/[^\d]/g, '').slice(0, 3)
    setQuantities(previous => ({ ...previous, [itemId]: cleaned }))
  }

  const book = async (item: BookingItem, type: 'INBOUND' | 'OUTBOUND'): Promise<void> => {
    if (busyId) return
    setErrors(previous => ({ ...previous, [item.id]: null }))
    const quantity = parsedQuantity(item.id)
    if (quantity == null) {
      setErrors(previous => ({ ...previous, [item.id]: t('stock.booking.invalidQuantity') }))
      return
    }
    const stockDelta = type === 'INBOUND' ? quantity : -quantity
    const nextStock = (item.stock ?? 0) + stockDelta
    if (nextStock < (item.sample_stock ?? 0)) {
      setErrors(previous => ({ ...previous, [item.id]: t('stock.booking.exceedsStock') }))
      return
    }
    setBusyId(item.id)
    try {
      await performBooking({ itemId: item.id, quantity, type })
      setQuantities(previous => ({ ...previous, [item.id]: '' }))
    } catch (error) {
      setErrors(previous => ({
        ...previous,
        [item.id]: describeFailure(error, t('stock.booking.failed')),
      }))
    } finally {
      setBusyId(null)
    }
  }

  return {
    quantityFor,
    setQuantity,
    errorFor: itemId => errors[itemId] ?? null,
    busyId,
    parsedQuantity,
    book,
  }
}
