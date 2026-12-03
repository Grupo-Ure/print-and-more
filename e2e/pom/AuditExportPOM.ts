import type { Locator, Page } from '@playwright/test'
import { TEST_IDS } from '../support/testIds'
import type { AuditExportGroup } from '../fixtures/auditExport'
import { UserMenuPOM } from './UserMenuPOM'
import { BasePOM } from './BasePOM'

const IDS = TEST_IDS.auditExportPage

/**
 * The Business Audit Export page (admins): the period, the groups, the format
 * and the export button.
 *
 * The period's calendar is third-party (react-day-picker) and portalled, so
 * its parts are located by role, label and data attribute inside the
 * test-ID'd popover — the documented exception to "test IDs only".
 */
export class AuditExportPOM extends BasePOM {
  readonly root: Locator
  /** The period's trigger; carries `data-from` / `data-to`. */
  readonly period: Locator
  /** The period's calendar popover. */
  readonly periodCalendar: Locator
  /** Shown while a group is left out. */
  readonly narrowed: Locator
  readonly exportButton: Locator
  /** After an export: what the file held; carries `data-entries`. */
  readonly result: Locator
  private readonly groups: Locator
  private readonly formats: Locator
  private readonly yearSelect: Locator
  private readonly monthSelect: Locator
  private readonly userMenu: UserMenuPOM

  constructor(page: Page) {
    super(page)
    this.root = page.getByTestId(IDS.root)
    this.period = this.root.getByTestId(IDS.period)
    this.periodCalendar = page.getByTestId(IDS.periodCalendar)
    this.narrowed = this.root.getByTestId(IDS.narrowed)
    this.exportButton = this.root.getByTestId(IDS.exportButton)
    this.result = this.root.getByTestId(IDS.result)
    this.groups = this.root.getByTestId(IDS.group)
    this.formats = this.root.getByTestId(IDS.format)
    // The calendar shows two months; the first month's selects move both.
    this.yearSelect = this.periodCalendar.getByRole('combobox', { name: /year/i }).first()
    this.monthSelect = this.periodCalendar.getByRole('combobox', { name: /month/i }).first()
    this.userMenu = new UserMenuPOM(page)
  }

  /** One group's checkbox, picked by its `data-group`. */
  group(key: AuditExportGroup): Locator {
    return this.withAttr(this.groups, 'data-group', key)
  }

  /** One format's button, picked by its `data-format`; carries `aria-pressed` while chosen. */
  format(key: string): Locator {
    return this.withAttr(this.formats, 'data-format', key)
  }

  /** The calendar's button for an ISO date (`yyyy-MM-dd`) in its own month, not as another month's outside day. */
  day(isoDate: string): Locator {
    return this.periodCalendar.locator(`[data-day="${isoDate}"]:not([data-outside])`).getByRole('button')
  }

  /** Opens the page from the account menu, as an admin reaches it. */
  async open(): Promise<void> {
    await this.userMenu.open()
    await this.userMenu.auditExport.click()
    await this.root.waitFor()
  }

  /**
   * Opens the period's calendar on the month of an ISO date, through the
   * year and month selects of its caption. Navigation only; the days picked
   * stay with the spec.
   */
  async showPeriodMonthOf(isoDate: string): Promise<void> {
    const [year, month] = isoDate.split('-').map(Number)
    await this.period.click()
    await this.periodCalendar.waitFor()
    await this.yearSelect.selectOption(String(year))
    // The month select's values count from 0.
    await this.monthSelect.selectOption(String(month - 1))
    await this.day(isoDate).waitFor()
  }
}
