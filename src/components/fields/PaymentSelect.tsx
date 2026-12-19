import { Wallet } from 'lucide-react'
import { type PaymentMethod } from '../../types/database'
import { glossaryOptions } from '../../i18n/glossary'
import { useWording } from '../../i18n/useWording'
import { SettingSelect } from './SettingSelect'

const PAYMENT_VALUES: readonly PaymentMethod[] = ['INVOICE', 'CASH']

type PaymentSelectProps = {
  value: PaymentMethod
  onChange: (value: PaymentMethod) => void
  disabled?: boolean
  /** Shown inside the trigger before the value, where no label stands above the field. */
  label?: string
  /** data-testid for the trigger — the field is shared by the order row and the product's Settings tab. */
  testId?: string
}

export function PaymentSelect({ value, onChange, disabled = false, label, testId }: PaymentSelectProps) {
  const { t } = useWording()
  return (
    <SettingSelect
      value={value}
      onChange={onChange}
      options={glossaryOptions(t, 'paymentMethod', PAYMENT_VALUES)}
      icon={Wallet}
      title={t('glossary.term.paymentMethod')}
      label={label}
      disabled={disabled}
      testId={testId}
    />
  )
}
