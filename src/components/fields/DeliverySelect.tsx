import { Truck } from 'lucide-react'
import { type DeliveryChoice } from '../../types/database'
import { glossaryOptions } from '../../i18n/glossary'
import { useWording } from '../../i18n/useWording'
import { SettingSelect } from './SettingSelect'

const DELIVERY_VALUES: readonly DeliveryChoice[] = ['PICKUP', 'SHIPPING']

type DeliverySelectProps = {
  value: DeliveryChoice
  onChange: (value: DeliveryChoice) => void
  disabled?: boolean
  /** Shown inside the trigger before the value, where no label stands above the field. */
  label?: string
  /** data-testid for the trigger — the field is shared by the order row and the product's Settings tab. */
  testId?: string
}

export function DeliverySelect({ value, onChange, disabled = false, label, testId }: DeliverySelectProps) {
  const { t } = useWording()
  return (
    <SettingSelect
      value={value}
      onChange={onChange}
      options={glossaryOptions(t, 'delivery', DELIVERY_VALUES)}
      icon={Truck}
      title={t('glossary.term.delivery')}
      label={label}
      disabled={disabled}
      testId={testId}
    />
  )
}
