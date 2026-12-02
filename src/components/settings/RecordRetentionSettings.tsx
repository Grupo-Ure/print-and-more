import { useRecordRetention, useUpdateRecordRetention } from '../../queries/recordRetentionQueries'
import { useConfirm } from '../ConfirmDialog'
import { useToast } from '../Toast'
import { WholeNumberField } from '../fields/WholeNumberField'
import { SettingRow } from './SettingRow'
import { TEST_IDS } from '@e2e/support/testIds'

const IDS = TEST_IDS.settings.records

/** The shortest period the database accepts: the shortest commercial retention period. */
const MIN_RETENTION_YEARS = 6

/** The longest period the database accepts. */
const MAX_RETENTION_YEARS = 30

/**
 * Settings → Record retention: how many years every record is kept after the
 * end of the calendar year of its last change (`record_retention_settings`).
 * A change confirms first, since a shorter period erases records at the next
 * run.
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
      .catch(() => showError('Record retention could not be saved'))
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
    </>
  )
}
