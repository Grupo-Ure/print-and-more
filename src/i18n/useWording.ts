import { useTranslation } from 'react-i18next'
import type { Wording } from '.'
import { toAppLanguage } from './languages'

/** The texts of the language the app is shown in; the component re-renders when it changes. */
export function useWording(): Wording {
  const { t, i18n } = useTranslation()
  return { t, language: toAppLanguage(i18n.language) }
}
