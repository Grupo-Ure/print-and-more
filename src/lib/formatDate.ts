import { addDays, differenceInCalendarDays, format, isSameYear, isValid, parse } from 'date-fns'
import type { Wording } from '../i18n'
import { DATE_STYLES } from '../i18n/languages'
import type { AppLanguage } from '../types/database'

/** Today's date as `YYYY-MM-DD`. */
export function todayDateOnly(): string {
  return new Date().toISOString().slice(0, 10)
}

/**
 * The deadline a new order starts with: one week from today (7 calendar
 * days), as `YYYY-MM-DD`. A week is the realistic turnaround for the work
 * that needs a deadline; the field stays editable. A local date on purpose —
 * a database default would use the server's timezone.
 */
export function defaultOrderDeadline(now: Date = new Date()): string {
  return format(addDays(now, 7), 'yyyy-MM-dd')
}

/** `YYYY-MM-DD` date-only portion of an ISO/date string; null for empty input. */
export function toDateOnly(value: string | null | undefined): string | null {
  if (value == null) return null
  const trimmed = value.trim()
  if (trimmed === '') return null
  return trimmed.length > 10 ? trimmed.slice(0, 10) : trimmed
}

export function formatDateDe(iso: string | null | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
}

/**
 * A date in human terms for lists: "Today", "Tomorrow", "Yesterday", otherwise
 * month name and day ("Sep 28th", "28. Sep"), with the year only when it is not
 * the current one ("Jan 5th, 2027"). Date-only values are read as local dates,
 * so a deadline never shifts by a day across time zones. '—' for empty or
 * invalid input.
 */
export function formatDateHuman(iso: string | null | undefined, wording: Wording, now: Date = new Date()): string {
  const date = parseLocalDate(iso, now)
  if (!date) return '—'
  const relative = relativeDay(iso, now)
  if (relative) return wording.t(`shared.date.${relative}`)
  return monthDay(date, wording.language, now)
}

/**
 * A date as month name and day ("Sep 28th", "28. Sep"; "Jan 5th, 2027" outside
 * the current year), never relative — for a date that is the content of a
 * sentence ("changed the deadline to Sep 28th"), where "Tomorrow" would go
 * stale. Date-only values are read as local dates. '—' for empty or invalid input.
 */
export function formatDateShort(
  iso: string | null | undefined,
  language: AppLanguage,
  now: Date = new Date(),
): string {
  const date = parseLocalDate(iso, now)
  return date ? monthDay(date, language, now) : '—'
}

/** A date as month name, day and year in full ("September 28th, 2026", "28. September 2026"). */
export function formatDateLong(date: Date, language: AppLanguage): string {
  return format(date, 'PPP', { locale: DATE_STYLES[language].locale })
}

/** The day of a timestamp in digits ("28/09/2026", "28.9.2026"), in local time. */
export function formatDateNumeric(iso: string, language: AppLanguage): string {
  return new Date(iso).toLocaleDateString(DATE_STYLES[language].numeric)
}

/**
 * A moment in human terms for logs: "Today, 14:05", "Yesterday, 09:30",
 * "Sep 28th, 14:05", with the year only when it is not the current one
 * ("Jan 5th, 2027, 14:05"). A timestamp is read in local time, so the day is
 * the one the user lived it on. Returns the input unchanged if it is not a
 * valid date.
 */
export function formatDateTimeHuman(iso: string, wording: Wording, now: Date = new Date()): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  const relative = relativeToNow(date, now)
  const day = relative ? wording.t(`shared.date.${relative}`) : monthDay(date, wording.language, now)
  return `${day}, ${format(date, 'HH:mm')}`
}

function monthDay(date: Date, language: AppLanguage, now: Date): string {
  const style = DATE_STYLES[language]
  return format(date, isSameYear(date, now) ? style.monthDay : style.monthDayYear, { locale: style.locale })
}

export type RelativeDay = 'today' | 'tomorrow' | 'yesterday'

/** "today" / "tomorrow" / "yesterday" when the date is one of them, else null. */
export function relativeDay(iso: string | null | undefined, now: Date = new Date()): RelativeDay | null {
  const date = parseLocalDate(iso, now)
  return date ? relativeToNow(date, now) : null
}

function relativeToNow(date: Date, now: Date): RelativeDay | null {
  const dayDiff = differenceInCalendarDays(date, now)
  if (dayDiff === 0) return 'today'
  if (dayDiff === 1) return 'tomorrow'
  if (dayDiff === -1) return 'yesterday'
  return null
}

/** The date-only part of an ISO string as a local date; null when empty or invalid. */
function parseLocalDate(iso: string | null | undefined, now: Date): Date | null {
  const dateOnly = toDateOnly(iso)
  if (!dateOnly) return null
  const date = parse(dateOnly, 'yyyy-MM-dd', now)
  return isValid(date) ? date : null
}

/** Short de-DE date + time; returns the input unchanged if it is not a valid date. */
export function formatDateTimeDe(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('de-DE', { dateStyle: 'short', timeStyle: 'short' })
}
