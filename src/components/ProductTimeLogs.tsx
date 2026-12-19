import { useState } from 'react'
import { Clock, List, Plus, Trash2 } from 'lucide-react'
import { fillSlots } from '../i18n/slots'
import { useWording } from '../i18n/useWording'
import { formatDateDe } from '../lib/formatDate'
import { formatMinutes } from '../lib/formatMinutes'
import { cn } from '../lib/utils'
import type { TimeLogRow } from '../services/timeLogService'
import {
  useCreateTimeLog,
  useDeleteTimeLog,
  useTimeLogMinutesByOrderId,
  useTimeLogsByProductId,
} from '../queries/timeLogQueries'
import { useCurrentUser, useIsAdmin } from '../queries/userQueries'
import { EmployeeCombobox } from './fields/EmployeeCombobox'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { UserAvatar } from './UserAvatar'
import { useConfirm } from './ConfirmDialog'
import { useToast } from './Toast'
import { TEST_IDS } from '@e2e/support/testIds'
import { failureMessage } from '../lib/failureMessage'

const IDS = TEST_IDS.orders.productDetail.timeLogs
const QUICK_IDS = TEST_IDS.orders.productDetail.quickTimeLog

/**
 * Worked-time log for one product: total, the individual entries (minutes,
 * date, attributed employee), and a form to log a new entry. Time is
 * attributed to the signed-in user; admins may pick someone else (RLS enforces
 * both). Admins can also delete a mistaken entry — every create/delete is
 * written to history by the service.
 */
export function ProductTimeLogs({
  orderId,
  productId,
  disabled,
}: {
  orderId: string
  productId: string
  /** True once the product is DONE — the log becomes read-only. */
  disabled: boolean
}) {
  const { t } = useWording()
  const logsQuery = useTimeLogsByProductId(productId)
  const { isAdmin } = useIsAdmin()
  const deleteLog = useDeleteTimeLog()
  const confirm = useConfirm()
  const { showError } = useToast()

  const logs = logsQuery.data ?? []
  const total = logs.reduce((sum, log) => sum + log.minutes, 0)

  const handleDelete = async (log: TimeLogRow) => {
    const confirmed = await confirm({
      title: t('timeLogs.delete.title'),
      description: t('timeLogs.delete.text', {
        duration: formatMinutes(t, log.minutes),
        user: log.user?.name ?? t('timeLogs.delete.unknownUser'),
        date: formatDateDe(log.created_at),
      }),
      confirmLabel: t('timeLogs.delete.confirm'),
      destructive: true,
    })
    if (!confirmed) return
    deleteLog.mutate(
      { orderId, log },
      { onError: error => showError(failureMessage(error, t('timeLogs.delete.failed'))) },
    )
  }

  return (
    // Rendered as the product's Time logs tab; the detail's column scrolls.
    <div data-testid={IDS.root} className="flex flex-col gap-2">
      <div className="text-base">
        {fillSlots(slots => t('timeLogs.total', slots), {
          duration: (
            <span
              key="duration"
              data-testid={IDS.total}
              data-minutes={total}
              className="font-semibold text-foreground tabular-nums"
            >
              {formatMinutes(t, total)}
            </span>
          ),
        })}
      </div>

      {/* min-h keeps the entry form from jumping while the list loads. */}
      <div className="min-h-24">
        {logsQuery.isLoading ? (
          <p className="text-sm! text-muted-foreground">{t('shared.loading')}</p>
        ) : logs.length === 0 ? (
          <p data-testid={IDS.empty} className="text-sm! text-muted-foreground">{t('timeLogs.empty')}</p>
        ) : (
          <ul data-testid={IDS.list} className="divide-y divide-border" aria-label={t('glossary.term.timeLogs')}>
          {logs.map(log => (
            <li
              key={log.id}
              data-testid={IDS.item}
              data-log-id={log.id}
              data-minutes={log.minutes}
              // Roomy rows: little information per entry, so larger type
              // makes the log readable at a glance.
              className="group grid grid-cols-[1fr_1fr_2fr_auto] items-center gap-3 py-3 text-base"
            >
              <span className="shrink-0 font-semibold tabular-nums">{formatMinutes(t, log.minutes)}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">
                {formatDateDe(log.created_at)}
              </span>
              <span
                className="flex min-w-0 items-center gap-2"
                title={
                  log.created_by && log.created_by.id !== log.user?.id
                    ? t('timeLogs.loggedBy', { user: log.created_by.name })
                    : undefined
                }
              >
                {log.user && (
                  <UserAvatar name={log.user.name} avatarUrl={log.user.avatar_url} className="size-8 text-base" />
                )}
                <span className="truncate">{log.user?.name ?? '—'}</span>
                {log.created_by && log.created_by.id !== log.user?.id && (
                  <span className="shrink-0 text-sm text-muted-foreground">{t('timeLogs.byUser', { user: log.created_by.name })}</span>
                )}
              </span>
              {isAdmin && !disabled && (
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  title={t('timeLogs.delete.confirm')}
                  aria-label={t('timeLogs.delete.confirm')}
                  data-testid={IDS.itemDelete}
                  className="opacity-0 group-hover:opacity-100 focus-visible:opacity-100 text-destructive hover:text-destructive"
                  disabled={deleteLog.isPending}
                  onClick={() => void handleDelete(log)}
                >
                  <Trash2 />
                </Button>
              )}
            </li>
          ))}
          </ul>
        )}
      </div>

      {!disabled && (
        <div className="shrink-0 border-t pt-3">
          <TimeLogEntryForm orderId={orderId} productId={productId} ids={IDS} />
        </div>
      )}
    </div>
  )
}

/**
 * Quick-log widget for the product's Basic info tab: log time for the product
 * at hand without opening the Time logs tab. Shows the product's total so the
 * entry is visibly counted, and a shortcut to the full log. Not rendered for a
 * DONE product — the caller decides, as with the tab.
 */
export function QuickTimeLog({
  orderId,
  productId,
  onShowAll,
  className,
}: {
  orderId: string
  productId: string
  /** Switches the product detail to the Time logs tab. */
  onShowAll: () => void
  className?: string
}) {
  const { t } = useWording()
  // The per-order minute map is already loaded for the product list, so the
  // total costs no extra request here (the mutation invalidates it).
  const minutesQuery = useTimeLogMinutesByOrderId(orderId)
  const total = minutesQuery.data?.[productId] ?? 0

  return (
    <section
      data-testid={QUICK_IDS.root}
      aria-label={t('timeLogs.log')}
      className={cn(
        'flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-md border bg-muted/40 px-3 py-2',
        className,
      )}
    >
      <div className="flex items-center gap-2 text-sm">
        <Clock className="size-4 text-muted-foreground" />
        <span className="font-medium">{t('timeLogs.log')}</span>
        <span className="text-muted-foreground">
          {fillSlots(slots => t('timeLogs.loggedSoFar', slots), {
            duration: (
              <span
                key="duration"
                data-testid={QUICK_IDS.total}
                data-minutes={total}
                className="font-semibold text-foreground tabular-nums"
              >
                {formatMinutes(t, total)}
              </span>
            ),
          })}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <TimeLogEntryForm orderId={orderId} productId={productId} ids={QUICK_IDS} announceSuccess />
        <Button
          type="button"
          variant="ghost"
          size="sm"
          data-testid={QUICK_IDS.showAll}
          onClick={onShowAll}
        >
          <List />
          {t('timeLogs.all')}
        </Button>
      </div>
    </section>
  )
}

/**
 * The entry form shared by the tab and the quick-log widget: minutes, the
 * admin-only "on behalf of" picker, and the submit button. Time is attributed
 * to the signed-in user unless an admin picks someone else (RLS enforces both).
 */
function TimeLogEntryForm({
  orderId,
  productId,
  ids,
  announceSuccess = false,
}: {
  orderId: string
  productId: string
  ids: { minutes: string; onBehalfOf: string; submit: string }
  /** Toast on success — for the widget, where the new entry is not shown in a list. */
  announceSuccess?: boolean
}) {
  const { t } = useWording()
  const { data: currentUser } = useCurrentUser()
  const { isAdmin } = useIsAdmin()
  const createLog = useCreateTimeLog()
  const { showError, showSuccess } = useToast()

  const [minutesInput, setMinutesInput] = useState('')
  // Admin-only "log on behalf of" target; null = the signed-in user.
  const [onBehalfOf, setOnBehalfOf] = useState<{ id: string; name: string } | null>(null)

  const parsedMinutes = parseInt(minutesInput, 10)
  const minutesValid = Number.isInteger(parsedMinutes) && parsedMinutes > 0

  const handleCreate = () => {
    if (!minutesValid || !currentUser || createLog.isPending) return
    const target = onBehalfOf ?? { id: currentUser.id, name: currentUser.name }
    createLog.mutate(
      { orderId, productId, minutes: parsedMinutes, user: target },
      {
        onSuccess: () => {
          setMinutesInput('')
          if (announceSuccess) {
            showSuccess(t('timeLogs.done', { duration: formatMinutes(t, parsedMinutes), user: target.name }))
          }
        },
        onError: error => showError(failureMessage(error, t('timeLogs.failed'))),
      },
    )
  }

  return (
    <div className="flex flex-wrap items-center justify-end gap-2">
      <Input
        type="number"
        min={1}
        placeholder={t('timeLogs.minutesPlaceholder')}
        className="w-20 h-8 text-sm"
        value={minutesInput}
        onChange={e => setMinutesInput(e.target.value)}
        onKeyDown={e => {
          if (e.key === 'Enter') handleCreate()
        }}
        aria-label={t('timeLogs.minutes')}
        data-testid={ids.minutes}
      />
      {isAdmin && (
        <EmployeeCombobox
          testId={ids.onBehalfOf}
          value={onBehalfOf?.id ?? currentUser?.id ?? null}
          onChange={user => setOnBehalfOf(user)}
          disabled={createLog.isPending}
        />
      )}
      <Button
        type="button"
        variant="default"
        size="sm"
        data-testid={ids.submit}
        disabled={!minutesValid || !currentUser || createLog.isPending}
        onClick={handleCreate}
      >
        <Plus />
        {t('timeLogs.log')}
      </Button>
    </div>
  )
}
