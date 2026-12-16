import type { TFunction } from 'i18next'

/** Display format for logged worked time: "45 min", "2 h", "2 h 05 min". */
export function formatMinutes(t: TFunction, total: number): string {
  if (total < 60) return t('shared.duration.minutes', { minutes: total })
  const hours = Math.floor(total / 60)
  const minutes = total % 60
  return minutes === 0
    ? t('shared.duration.hours', { hours })
    : t('shared.duration.hoursAndMinutes', { hours, minutes: String(minutes).padStart(2, '0') })
}
