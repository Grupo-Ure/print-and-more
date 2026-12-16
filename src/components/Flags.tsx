import { ArrowUp, CalendarX, CircleAlert, MailX } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useWording } from '../i18n/useWording'
import { formatDateTimeDe } from '../lib/formatDate'

/**
 * Row flags shared by the order sidebar, the product list and the production feed.
 * All are the same red; the shape tells them apart.
 */
type FlagProps = {
  /** Icon size in px — each list sizes its flags to its own row. */
  size: number
  testId?: string
}

/** Something the product needs is missing (`isMissingInfo`). */
export function MissingInfoFlag({ size, testId }: FlagProps) {
  const { t } = useWording()
  const label = t('glossary.term.missingInformation')
  return (
    <span data-testid={testId} title={label} className="inline-flex shrink-0">
      <CircleAlert size={size} className="text-red-600" aria-label={label} />
    </span>
  )
}

/** The deadline has passed while work is still open (`isDeadlineMissed`). */
export function DeadlineMissedFlag({ size, testId }: FlagProps) {
  const { t } = useWording()
  const label = t('glossary.term.deadlineMissed')
  return (
    <span data-testid={testId} title={label} className="inline-flex shrink-0">
      <CalendarX size={size} strokeWidth={1.5} className="text-red-600" aria-label={label} />
    </span>
  )
}

/**
 * A mail to the customer's address bounced (`customers.email_bounced_at`); the
 * address is the problem, and changing it on the customer clears the flag.
 */
export function EmailBouncedFlag({ size, testId, bouncedAt }: FlagProps & { bouncedAt: string }) {
  const { t } = useWording()
  const title = t('shared.flag.emailBouncedOn', { date: formatDateTimeDe(bouncedAt) })
  return (
    <span data-testid={testId} title={title} className="inline-flex shrink-0">
      <MailX size={size} className="text-red-600" aria-label={t('shared.flag.emailBounced')} />
    </span>
  )
}

/** The order or product has high priority (effective priority for a product). */
export function HighPriorityFlag({ size, testId, animate = false }: FlagProps & {
  /** Bounce the arrow — for lists where high priority must catch the eye. */
  animate?: boolean
}) {
  const { t } = useWording()
  const label = t('shared.flag.highPriority')
  return (
    <span data-testid={testId} title={label} className="inline-flex shrink-0">
      <ArrowUp
        size={size}
        className={cn('text-red-600', animate && 'animate-bounce')}
        aria-label={label}
      />
    </span>
  )
}
