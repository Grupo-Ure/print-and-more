import { Flag } from 'lucide-react'
import { type Priority } from '../../types/database'
import { glossaryOptions } from '../../i18n/glossary'
import { useWording } from '../../i18n/useWording'
import { SettingSelect } from './SettingSelect'

const PRIORITY_VALUES: readonly Priority[] = ['NORMAL', 'HIGH']

type PrioritySelectProps = {
  value: Priority
  onChange: (value: Priority) => void
  disabled?: boolean
  /** Shown inside the trigger before the value, where no label stands above the field. */
  label?: string
  /** data-testid for the trigger — the field is shared by the order row and the product's Settings tab. */
  testId?: string
}

export function PrioritySelect({ value, onChange, disabled = false, label, testId }: PrioritySelectProps) {
  const { t } = useWording()
  return (
    <SettingSelect
      value={value}
      onChange={onChange}
      options={glossaryOptions(t, 'priority', PRIORITY_VALUES)}
      icon={Flag}
      title={t('glossary.term.priority')}
      label={label}
      disabled={disabled}
      testId={testId}
    />
  )
}
