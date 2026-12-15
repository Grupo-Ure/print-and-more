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
  const { showError } = useToast()
  const confirm = useConfirm()
  const { data: settings } = useRecordRetention()
  const updateSettings = useUpdateRecordRetention()

  const saveRetentionYears = async (next: number | null): Promise<unknown> => {
    if (next === null || !settings) return
    const confirmed = await confirm({
      title: `Keep records for ${next} years?`,
      description: `At the next run, every record whose last change lies more than ${next} full calendar years back is erased. This cannot be undone.`,
      confirmLabel: 'Change period',
      destructive: next < settings.retention_years,
    })
    if (!confirmed) return
    return updateSettings
      .mutateAsync({ retention_years: next })
      .catch(error => showError(failureMessage(error, 'Record retention could not be saved')))
  }

  return (
    <>
      <h1>Record retention</h1>

      <section data-testid={IDS.root} className="rounded-md border border-neutral-200">
        <SettingRow
          title="Keep records for (years)"
          description="How long every order, customer, stock booking and mail is kept after the end of the year it last changed in. Once that time has passed, it is erased."
        >
          <WholeNumberField
            testId={IDS.retentionYears}
            label="Keep records for so many years"
            value={settings?.retention_years ?? null}
            min={MIN_RETENTION_YEARS}
            max={MAX_RETENTION_YEARS}
            disabled={!settings || updateSettings.isPending}
            onSave={saveRetentionYears}
          />
        </SettingRow>
      </section>

      <ErasureStatus />

      <h2 className="mt-2 font-semibold">Runs that erased records</h2>
      <ErasingRunList />
    </>
  )
}

/** What the next run would erase, and when the erasure last ran. */
function ErasureStatus() {
  const wording = useWording()
  const { data: due } = useRecordsDue()
  const { data: lastRun, isLoading: lastRunLoading } = useLastErasureRun()

  return (
    <section className="rounded-md border border-neutral-200">
      <SettingRow
        title="Next run"
        description="What the next nightly run would erase with this period. Records only become due on 1 January."
      >
        <span
          data-testid={IDS.nextRun}
          data-orders={due?.orders ?? ''}
          data-customers={due?.customers ?? ''}
          data-stock-bookings={due?.stockBookings ?? ''}
          data-emails={due?.emails ?? ''}
          className="shrink-0 text-right text-neutral-700"
        >
          {due ? describeDue(due) : ''}
        </span>
      </SettingRow>
      <SettingRow title="Last run" description="The erasure runs every night and records each run, whatever it erased.">
        <span data-testid={IDS.lastRun} data-ran-at={lastRun?.ran_at ?? ''} className="shrink-0 text-neutral-700">
          {lastRun ? formatDateTimeHuman(lastRun.ran_at, wording) : lastRunLoading ? '' : 'Not yet'}
        </span>
      </SettingRow>
    </section>
  )
}

/** "3 orders, 1 customer", or "Nothing" when nothing is due. */
function describeDue(due: RecordsDue): string {
  const parts = [
    countOf(due.orders, 'order', 'orders'),
    countOf(due.customers, 'customer', 'customers'),
    countOf(due.stockBookings, 'stock booking', 'stock bookings'),
    countOf(due.emails, 'mail', 'mails'),
  ].filter(part => part !== null)
  return parts.length > 0 ? parts.join(', ') : 'Nothing'
}

function countOf(count: number, one: string, many: string): string | null {
  if (count === 0) return null
  return `${count} ${count === 1 ? one : many}`
}

/** The runs that erased something, newest first, with what each erased. */
function ErasingRunList() {
  const { data: runs, isLoading } = useErasingRuns()

  return (
    <section data-testid={RUN_IDS.root} className="shrink-0 overflow-x-auto rounded-md border border-neutral-200">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="pl-4">Ran</TableHead>
            <TableHead>Period</TableHead>
            <TableHead>Orders</TableHead>
            <TableHead>Products</TableHead>
            <TableHead>Files</TableHead>
            <TableHead>Customers</TableHead>
            <TableHead>Stock bookings</TableHead>
            <TableHead>Mails</TableHead>
            <TableHead className="pr-4">History entries</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {!isLoading && runs?.length === 0 && (
            <TableRow>
              <TableCell data-testid={RUN_IDS.empty} colSpan={9} className="pl-4 text-neutral-500">
                No run has erased anything yet.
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
        {run.retention_years} years
        <span className="block text-xs text-neutral-500">up to {run.cutoff_year}</span>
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
