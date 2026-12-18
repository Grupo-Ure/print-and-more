import { Minus, Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useWording } from '../../i18n/useWording'
import { stockInputClass } from './stockShared'
import type { BookingItem, StockBooking } from './useStockBooking'
import { TEST_IDS } from '@e2e/support/testIds'

const IDS = TEST_IDS.stock.booking

type BookingFieldProps = {
  item: BookingItem
  booking: StockBooking
}

/** Quantity input with stock-in / stock-out buttons, one per table row. */
export function BookingField({ item, booking }: BookingFieldProps) {
  const { t } = useWording()
  const quantity = booking.parsedQuantity(item.id)
  const inboundDisabled = quantity == null || booking.busyId != null
  const outboundDisabled =
    inboundDisabled || (quantity != null && quantity > (item.stock ?? 0) - (item.sample_stock ?? 0))
  const error = booking.errorFor(item.id)

  return (
    <div>
      <div className="inline-flex items-center gap-1.5">
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={999}
          step={1}
          value={booking.quantityFor(item.id)}
          onChange={event => booking.setQuantity(item.id, event.target.value)}
          className={cn(stockInputClass, 'w-13 px-2 text-right tabular-nums [appearance:textfield]')}
          aria-label={t('stock.booking.quantity')}
          data-testid={IDS.quantity}
        />
        <Button
          type="button"
          variant="outline"
          size="icon"
          data-testid={IDS.increase}
          disabled={inboundDisabled}
          onClick={() => void booking.book(item, 'INBOUND')}
          title={t('stock.booking.increase')}
          aria-label={t('stock.booking.increase')}
        >
          <Plus />
        </Button>
        <Button
          type="button"
          variant="outline"
          size="icon"
          data-testid={IDS.decrease}
          disabled={outboundDisabled}
          onClick={() => void booking.book(item, 'OUTBOUND')}
          title={t('stock.booking.decrease')}
          aria-label={t('stock.booking.decrease')}
        >
          <Minus />
        </Button>
      </div>
      {error && <div data-testid={IDS.error} className="mt-1 text-xs text-destructive">{error}</div>}
    </div>
  )
}
