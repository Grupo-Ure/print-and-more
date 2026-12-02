import type { Locator, Page } from '@playwright/test'
import { TEST_IDS } from '../support/testIds'
import { BasePOM } from './BasePOM'
import { ConfirmDialogPOM } from './ConfirmDialogPOM'

const IDS = TEST_IDS.settings.records

/**
 * Settings → Record retention: one number field (`record_retention_settings`),
 * saving when it is left after the change is confirmed.
 */
export class RecordRetentionSettingsPOM extends BasePOM {
  readonly root: Locator
  /** Years every record is kept; `data-value` = the stored value, empty while loading. */
  readonly retentionYears: Locator
  /** The confirmation a change asks for before it is saved. */
  readonly confirmDialog: ConfirmDialogPOM

  constructor(page: Page) {
    super(page)
    this.root = page.getByTestId(IDS.root)
    this.retentionYears = this.root.getByTestId(IDS.retentionYears)
    this.confirmDialog = new ConfirmDialogPOM(page)
  }

  /** The field once the database holds that value — a draft being typed does not match. */
  stored(value: number): Locator {
    return this.withAttr(this.retentionYears, 'data-value', String(value))
  }
}
