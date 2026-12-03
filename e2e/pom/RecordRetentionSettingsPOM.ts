import type { Locator, Page } from '@playwright/test'
import type { ErasureRunCounts } from '../support/database'
import { TEST_IDS } from '../support/testIds'
import { BasePOM } from './BasePOM'
import { ConfirmDialogPOM } from './ConfirmDialogPOM'

const IDS = TEST_IDS.settings.records

/** What the section shows the next run would erase. */
export type RecordsDueShown = {
  orders: number
  customers: number
  stockBookings: number
  emails: number
}

/**
 * Settings → Record retention: one number field (`record_retention_settings`),
 * saving when it is left after the change is confirmed; below it, what the
 * next run would erase, when the erasure last ran, and the runs that erased
 * something.
 */
export class RecordRetentionSettingsPOM extends BasePOM {
  readonly root: Locator
  /** Years every record is kept; `data-value` = the stored value, empty while loading. */
  readonly retentionYears: Locator
  /** The confirmation a change asks for before it is saved. */
  readonly confirmDialog: ConfirmDialogPOM
  /** What the next run would erase; the counts in its data attributes. */
  readonly nextRun: Locator
  /** When the erasure last ran; `data-ran-at`. */
  readonly lastRun: Locator
  /** The list of the runs that erased something. */
  readonly runs: Locator
  /** Shown in the list while no run has erased anything. */
  readonly runsEmpty: Locator
  private readonly runRows: Locator

  constructor(page: Page) {
    super(page)
    this.root = page.getByTestId(IDS.root)
    this.retentionYears = this.root.getByTestId(IDS.retentionYears)
    this.confirmDialog = new ConfirmDialogPOM(page)
    this.nextRun = page.getByTestId(IDS.nextRun)
    this.lastRun = page.getByTestId(IDS.lastRun)
    this.runs = page.getByTestId(IDS.runs.root)
    this.runsEmpty = this.runs.getByTestId(IDS.runs.empty)
    this.runRows = this.runs.getByTestId(IDS.runs.row)
  }

  /** The field once the database holds that value — a draft being typed does not match. */
  stored(value: number): Locator {
    return this.withAttr(this.retentionYears, 'data-value', String(value))
  }

  /** The list's row of one run, by its id. */
  run(runId: string): Locator {
    return this.withAttr(this.runRows, 'data-run-id', runId)
  }

  // ── Reads (for a spec's Assert stage, through expect.poll) ──────────────

  /** The counts a run's row shows. */
  async runCounts(runId: string): Promise<ErasureRunCounts> {
    return this.run(runId).evaluate(row => {
      const count = (name: string) => Number(row.getAttribute(`data-${name}`))
      return {
        orders: count('orders'),
        products: count('products'),
        files: count('files'),
        customers: count('customers'),
        stock_bookings: count('stock-bookings'),
        emails: count('emails'),
        history_entries: count('history-entries'),
      }
    })
  }

  /** When a run's row says it ran, in milliseconds since the epoch. */
  async runRanAt(runId: string): Promise<number> {
    const ranAt = await this.run(runId).getAttribute('data-ran-at')
    return Date.parse(ranAt ?? '')
  }

  /** When the section says the erasure last ran, in milliseconds since the epoch; null before it has. */
  async lastRunAt(): Promise<number | null> {
    const ranAt = await this.lastRun.getAttribute('data-ran-at')
    return ranAt ? Date.parse(ranAt) : null
  }

  /** What the section says the next run would erase; null while it is still loading. */
  async recordsDue(): Promise<RecordsDueShown | null> {
    return this.nextRun.evaluate(element => {
      const count = (name: string) => element.getAttribute(`data-${name}`) ?? ''
      if (count('orders') === '') return null
      return {
        orders: Number(count('orders')),
        customers: Number(count('customers')),
        stockBookings: Number(count('stock-bookings')),
        emails: Number(count('emails')),
      }
    })
  }

  // ── Navigation (for a spec's Setup stage) ───────────────────────────────

  /** Waits until the list of runs has loaded: a row or the empty line shows. */
  async waitForRuns(): Promise<void> {
    await this.runRows.or(this.runsEmpty).first().waitFor()
  }
}
