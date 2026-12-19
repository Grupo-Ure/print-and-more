import { useState } from 'react'
import { format, parse } from 'date-fns'
import { CalendarIcon, ChevronsUpDown } from 'lucide-react'
import type { DateRange } from 'react-day-picker'
import { cn } from '@/lib/utils'
import type { Wording } from '../../i18n'
import { DATE_STYLES } from '../../i18n/languages'
import { useWording } from '../../i18n/useWording'
import { formatDateShort } from '../../lib/formatDate'
import { Button } from '../ui/button'
import { Calendar } from '../ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover'

type DateRangeFilterProps = {
  /** `YYYY-MM-DD`, or empty for an open start. */
  from: string
  /** `YYYY-MM-DD`, or empty for an open end. */
  to: string
  onChange: (range: { from: string; to: string }) => void
  /** data-testid for the trigger; `data-from` / `data-to` carry the range. */
  testId?: string
  /** data-testid for the calendar popover (portalled, so it cannot be found through the trigger). */
  calendarTestId?: string
  /**
   * A period rather than a filter: both ends are wanted, so there is no *Any
   * date*; a click on a complete range starts a new one, the next click ends
   * it, and the popover closes once both ends are picked.
   */
  required?: boolean
  /** `dropdown` puts month and year selects in the caption, for a range far from today. */
  captionLayout?: 'label' | 'dropdown'
  /** The first month the calendar reaches (and its year select offers). */
  startMonth?: Date
  /** The last month the calendar reaches (and its year select offers). */
  endMonth?: Date
}

function toDate(value: string): Date | undefined {
  return value ? parse(value, 'yyyy-MM-dd', new Date()) : undefined
}

function toValue(date: Date | undefined): string {
  return date ? format(date, 'yyyy-MM-dd') : ''
}

/** "Oct 3rd – Oct 17th", "From Oct 3rd", "Until Oct 17th", or null for no range. */
function rangeLabel(from: string, to: string, { t, language }: Wording): string | null {
  if (from && to) return from === to ? formatDateShort(from, language) : `${formatDateShort(from, language)} – ${formatDateShort(to, language)}`
  if (from) return t('shared.dateRange.from', { date: formatDateShort(from, language) })
  if (to) return t('shared.dateRange.until', { date: formatDateShort(to, language) })
  return null
}

/**
 * A date range in a popover: shadcn's date range picker pattern — the
 * `Calendar` in range mode, two months side by side — behind a combobox-style
 * trigger that names the range. The first click starts the range, the second
 * ends it; *Any date* clears it. With `required` it is a period picker (see
 * the prop).
 */
export function DateRangeFilter({
  from,
  to,
  onChange,
  testId,
  calendarTestId,
  required = false,
  captionLayout = 'label',
  startMonth,
  endMonth,
}: DateRangeFilterProps) {
  const [open, setOpen] = useState(false)
  const wording = useWording()
  const { t, language } = wording
  const label = rangeLabel(from, to, wording)
  const selected: DateRange | undefined = from || to ? { from: toDate(from), to: toDate(to) } : undefined

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="combobox"
          size="sm"
          role="combobox"
          aria-expanded={open}
          aria-label={t('shared.dateRange.label')}
          data-testid={testId}
          data-from={from || undefined}
          data-to={to || undefined}
          className="w-52 justify-between"
        >
          <span className={cn('flex min-w-0 items-center gap-1.5', !label && 'text-muted-foreground')}>
            <CalendarIcon className="size-4 shrink-0 opacity-60" />
            <span className="truncate">{label ?? t('shared.dateRange.any')}</span>
          </span>
          <ChevronsUpDown className="opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0" data-testid={calendarTestId}>
        <Calendar
          mode="range"
          locale={DATE_STYLES[language].locale}
          numberOfMonths={2}
          captionLayout={captionLayout}
          startMonth={startMonth}
          endMonth={endMonth}
          defaultMonth={toDate(from) ?? toDate(to)}
          selected={selected}
          resetOnSelect={required}
          onSelect={range => {
            // A second click on a one-day period would clear it; a period keeps its day instead.
            if (required && !range?.from) return
            onChange({ from: toValue(range?.from), to: toValue(range?.to) })
            // A period's first click leaves its end open; the click that sets it completes the pick.
            if (required && range?.from && range.to) setOpen(false)
          }}
        />
        {!required && (
          <div className="flex justify-end border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={!label}
              onClick={() => {
                onChange({ from: '', to: '' })
                setOpen(false)
              }}
            >
              {t('shared.dateRange.any')}
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}
