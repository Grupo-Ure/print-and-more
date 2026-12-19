import { useWording } from '../../i18n/useWording'
import {
  useCustomerApprovalSettings,
  useUpdateCustomerApprovalSettings,
} from '../../queries/customerApprovalSettingsQueries'
import type { CustomerApprovalSettingsPatch } from '../../services/customerApprovalSettingsService'
import { useToast } from '../Toast'
import { WholeNumberField } from '../fields/WholeNumberField'
import { SettingRow } from './SettingRow'
import { TEST_IDS } from '@e2e/support/testIds'
import { failureMessage } from '../../lib/failureMessage'

const IDS = TEST_IDS.settings.approval

/** The longest an approval link may stay valid. */
const MAX_EXPIRY_DAYS = 365

/** The longest proof copies may be kept after billing: ten years. */
const MAX_RETENTION_DAYS = 3650

/**
 * Settings → Customer approval: how long a customer's approval link stays
 * valid, and how long the proof copies sent with it are kept once the order
 * is billed (`customer_approval_settings`). Each field saves on its own, the
 * moment it is left.
 */
export function ApprovalSettings() {
  const { t } = useWording()
  const { showError } = useToast()
  const { data: settings } = useCustomerApprovalSettings()
  const updateSettings = useUpdateCustomerApprovalSettings()

  const save = (patch: CustomerApprovalSettingsPatch): Promise<unknown> =>
    updateSettings.mutateAsync(patch).catch(error => showError(failureMessage(error, t('settings.approval.notSaved'))))

  const isSaving = (setting: keyof CustomerApprovalSettingsPatch): boolean =>
    updateSettings.isPending && updateSettings.variables?.[setting] !== undefined

  return (
    <>
      <h1>{t('settings.approval.title')}</h1>

      <section data-testid={IDS.root} className="rounded-md border border-neutral-200">
        <SettingRow
          title={t('settings.approval.expiry.title')}
          description={t('settings.approval.expiry.text')}
        >
          <WholeNumberField
            testId={IDS.expiryDays}
            label={t('settings.approval.expiry.field')}
            value={settings?.expiry_days ?? null}
            min={1}
            max={MAX_EXPIRY_DAYS}
            disabled={!settings || isSaving('expiry_days')}
            onSave={next => save({ expiry_days: next ?? undefined })}
          />
        </SettingRow>
        <SettingRow
          title={t('settings.approval.retention.title')}
          description={t('settings.approval.retention.text')}
        >
          <WholeNumberField
            testId={IDS.retentionDays}
            label={t('settings.approval.retention.field')}
            value={settings?.retention_days ?? null}
            min={1}
            max={MAX_RETENTION_DAYS}
            disabled={!settings || isSaving('retention_days')}
            onSave={next => save({ retention_days: next ?? undefined })}
          />
        </SettingRow>
      </section>
    </>
  )
}
