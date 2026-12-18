import type { TFunction } from 'i18next'
import { useWording } from '../../i18n/useWording'
import { formatDateTimeHuman } from '../../lib/formatDate'
import {
  useErasingRuns,
  useLastErasureRun,
  useRecordRetention,
  useRecordsDue,
  useUpdateRecordRetention,
} from '../../queries/recordRetentionQueries'
import type { RecordErasureRun, RecordsDue } from '../../services/recordRetentionService'
import { useConfirm } from '../ConfirmDialog'
import { useToast } from '../Toast'
import { WholeNumberField } from '../fields/WholeNumberField'
import { SettingRow } from './SettingRow'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { TEST_IDS } from '@e2e/support/testIds'
import { failureMessage } from '../../lib/failureMessage'

const IDS = TEST_IDS.settings.records
const RUN_IDS = IDS.runs

/** The shortest period the database accepts: the shortest commercial retention period. */
const MIN_RETENTION_YEARS = 6

/** The longest period the database accepts. */
const MAX_RETENTION_YEARS = 30

/**
 * Settings → Record retention: how many years every record is kept after the
 * end of the calendar year of its last change (`record_retention_settings`),
 * what the next nightly run would erase with it, when the erasure last ran,
 * and the runs that erased something. A change of the period confirms first,
 * since a shorter period erases records at the next run.
 */
export function RecordRetentionSettings() {
  const { t } = useWording()
  const { showError } = useToast()
  const confirm = useConfirm()
  const { data: settings } = useRecordRetention()
  const updateSettings = useUpdateRecordRetention()

  const saveRetentionYears = async (next: number | null): Promise<unknown> => {
    if (next === null || !settings) return
    const confirmed = await confirm({
      title: t('settings.records.changeTitle', { years: next }),
      description: t('settings.records.changeText', { years: next }),
      confirmLabel: t('settings.records.changeConfirm'),
      destructive: next < settings.retention_years,
    })
    if (!confirmed) return
    return updateSettings
      .mutateAsync({ retention_years: next })
      .catch(error => showError(failureMessage(error, t('settings.records.notSaved'))))
  }

  return (
    <>
      <h1>{t('settings.records.title')}</h1>

      <section data-testid={IDS.root} className="rounded-md border border-neutral-200">
        <SettingRow
          title={t('settings.records.keepFor')}
          description={t('settings.records.keepForText')}
        >
          <WholeNumberField
            testId={IDS.retentionYears}
            label={t('settings.records.keepForField')}
            value={settings?.retention_years ?? null}
            min={MIN_RETENTION_YEARS}
            max={MAX_RETENTION_YEARS}
            disabled={!settings || updateSettings.isPending}
            onSave={saveRetentionYears}
          />
        </SettingRow>
      </section>

      <ErasureStatus />

      <h2 className="mt-2 font-semibold">{t('settings.records.runs.title')}</h2>
      <ErasingRunList />
    </>
  )
}

/** What the next run would erase, and when the erasure last ran. */
function ErasureStatus() {
  const wording = useWording()
  const { t } = wording
  const { data: due } = useRecordsDue()
  const { data: lastRun, isLoading: lastRunLoading } = useLastErasureRun()

  return (
    <section className="rounded-md border border-neutral-200">
      <SettingRow
        title={t('settings.records.nextRun')}
        description={t('settings.records.nextRunText')}
      >
        <span
          data-testid={IDS.nextRun}
          data-orders={due?.orders ?? ''}
          data-customers={due?.customers ?? ''}
          data-stock-bookings={due?.stockBookings ?? ''}
          data-emails={due?.emails ?? ''}
          className="shrink-0 text-right text-neutral-700"
        >
          {due ? describeDue(t, due) : ''}
        </span>
      </SettingRow>
      <SettingRow title={t('settings.records.lastRun')} description={t('settings.records.lastRunText')}>
        <span data-testid={IDS.lastRun} data-ran-at={lastRun?.ran_at ?? ''} className="shrink-0 text-neutral-700">
          {lastRun ? formatDateTimeHuman(lastRun.ran_at, wording) : lastRunLoading ? '' : t('settings.records.notYet')}
        </span>
      </SettingRow>
    </section>
  )
}

/** "3 orders, 1 customer", or "Nothing" when nothing is due. */
function describeDue(t: TFunction, due: RecordsDue): string {
  const parts = [
    due.orders > 0 && t('shared.count.orders', { count: due.orders }),
    due.customers > 0 && t('shared.count.customers', { count: due.customers }),
    due.stockBookings > 0 && t('settings.records.stockBookingCount', { count: due.stockBookings }),
    due.emails > 0 && t('settings.records.mailCount', { count: due.emails }),
  ].filter(part => part !== false)
  return parts.length > 0 ? parts.join(', ') : t('settings.records.nothing')
}

/** The runs that erased something, newest first, with what each erased. */
function ErasingRunList() {
  const { t } = useWording()
  const { data: runs, isLoading } = useErasingRuns()

  return (
    <section data-testid={RUN_IDS.root} className="shrink-0 overflow-x-auto rounded-md border border-neutral-200">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">{t('settings.records.runs.ran')}</TableHead>
            <TableHead>{t('settings.records.runs.period')}</TableHead>
            <TableHead>{t('glossary.term.orders')}</TableHead>
            <TableHead>{t('auditExport.record.products')}</TableHead>
            <TableHead>{t('auditExport.record.files')}</TableHead>
            <TableHead>{t('auditExport.record.customers')}</TableHead>
            <TableHead>{t('settings.records.runs.stockBookings')}</TableHead>
            <TableHead>{t('settings.emails.mails')}</TableHead>
            <TableHead className="pr-4">{t('settings.records.runs.historyEntries')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {!isLoading && runs?.length === 0 && (
            <TableRow>
              <TableCell data-testid={RUN_IDS.empty} colSpan={9} className="pl-4 text-neutral-500">
                {t('settings.records.runs.empty')}
              </TableCell>
            </TableRow>
          )}
          {runs?.map(run => <ErasingRunRow key={run.id} run={run} />)}
        </TableBody>
      </Table>
    </section>
  )
}

function ErasingRunRow({ run }: { run: RecordErasureRun }) {
  const wording = useWording()
  return (
    <TableRow
      data-testid={RUN_IDS.row}
      data-run-id={run.id}
      data-ran-at={run.ran_at}
      data-orders={run.orders}
      data-products={run.products}
      data-files={run.files}
      data-customers={run.customers}
      data-stock-bookings={run.stock_bookings}
      data-emails={run.emails}
      data-history-entries={run.history_entries}
    >
      <TableCell className="pl-4 whitespace-nowrap">{formatDateTimeHuman(run.ran_at, wording)}</TableCell>
      <TableCell className="whitespace-nowrap">
        {wording.t('settings.records.runs.years', { years: run.retention_years })}
        <span className="block text-xs text-neutral-500">{wording.t('settings.records.runs.upTo', { year: run.cutoff_year })}</span>
      </TableCell>
      <TableCell>{run.orders}</TableCell>
      <TableCell>{run.products}</TableCell>
      <TableCell>{run.files}</TableCell>
      <TableCell>{run.customers}</TableCell>
      <TableCell>{run.stock_bookings}</TableCell>
      <TableCell>{run.emails}</TableCell>
      <TableCell className="pr-4">{run.history_entries}</TableCell>
    </TableRow>
  )
}
