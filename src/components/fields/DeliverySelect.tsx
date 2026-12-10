import { Truck } from 'lucide-react'
import { type DeliveryChoice } from '../../types/database'
import { SettingSelect } from './SettingSelect'

const DELIVERY_OPTIONS: { value: DeliveryChoice; label: string }[] = [
  { value: 'PICKUP', label: 'Pickup' },
  { value: 'SHIPPING', label: 'Shipping' },
]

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
  return (
    <SettingSelect
      value={value}
      onChange={onChange}
      options={DELIVERY_OPTIONS}
      icon={Truck}
      title="Delivery"
      label={label}
      disabled={disabled}
      testId={testId}
    />
  )
}
