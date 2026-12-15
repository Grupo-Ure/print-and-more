import { APP_LANGUAGES, toAppLanguage } from '../../i18n/languages'
import { useWording } from '../../i18n/useWording'
import type { AppLanguage } from '../../types/database'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select'

type LanguageSelectProps = {
  value: AppLanguage
  onChange: (value: AppLanguage) => void
  disabled?: boolean
  /** data-testid for the trigger. */
  testId?: string
  /** data-testid for each language in the opened select. */
  optionTestId?: string
}

/** One of the app's languages, each listed under its own name whichever language is on. */
export function LanguageSelect({ value, onChange, disabled = false, testId, optionTestId }: LanguageSelectProps) {
  const { t } = useWording()

  return (
    <Select value={value} disabled={disabled} onValueChange={next => onChange(toAppLanguage(next))}>
      <SelectTrigger
        aria-label={t('account.profile.language')}
        data-testid={testId}
        data-value={value}
        className="w-40"
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {APP_LANGUAGES.map(language => (
          <SelectItem
            key={language.value}
            value={language.value}
            lang={language.value}
            data-testid={optionTestId}
            data-language={language.value}
          >
            {language.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
