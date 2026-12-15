import { de } from 'react-day-picker/locale/de'
import { enUS } from 'react-day-picker/locale/en-US'
import type { DayPickerLocale } from 'react-day-picker'
import type { AppLanguage } from '../types/database'

/** The app's languages, each under the name its own speakers look for — the same whichever language is on. */
export const APP_LANGUAGES: readonly { value: AppLanguage; label: string }[] = [
  { value: 'de', label: 'Deutsch' },
  { value: 'en', label: 'English' },
]

/** What an account starts in, and what the sign-in screen shows on a computer nobody has used yet. */
const DEFAULT_LANGUAGE: AppLanguage = 'de'

const STORAGE_KEY = 'pam.language'

export function toAppLanguage(value: string | null | undefined): AppLanguage {
  return APP_LANGUAGES.find(language => language.value === value)?.value ?? DEFAULT_LANGUAGE
}

/** The language last used on this computer: all there is to go by until a user has signed in. */
export function rememberedLanguage(): AppLanguage {
  return toAppLanguage(localStorage.getItem(STORAGE_KEY))
}

export function rememberLanguage(language: AppLanguage): void {
  localStorage.setItem(STORAGE_KEY, language)
}

/** How a language writes its dates: month and weekday names, and the order of day and month. */
type DateStyle = {
  /** A date-fns locale that also carries the calendar's own labels ("Go to the next month"). */
  locale: DayPickerLocale
  /** date-fns pattern of a day in the current year: "Sep 28th", "28. Sep". */
  monthDay: string
  /** The same with its year. */
  monthDayYear: string
  /** The locale `Intl` writes an all-digits date in. */
  numeric: string
}

export const DATE_STYLES: Record<AppLanguage, DateStyle> = {
  de: { locale: de, monthDay: 'd. MMM', monthDayYear: 'd. MMM yyyy', numeric: 'de-DE' },
  en: { locale: enUS, monthDay: 'MMM do', monthDayYear: 'MMM do, yyyy', numeric: 'en-GB' },
}
