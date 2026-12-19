import i18next, { type TFunction } from 'i18next'
import { initReactI18next } from 'react-i18next'
import type { AppLanguage } from '../types/database'
import { rememberedLanguage, rememberLanguage, toAppLanguage } from './languages'
import { de } from './locales/de'
import { en } from './locales/en'

/**
 * What a function that words something needs: the texts of one language, and
 * which language that is (dates are written by it). Components take it from
 * `useWording`; functions outside React are handed it.
 */
export type Wording = { t: TFunction; language: AppLanguage }

i18next.on('languageChanged', value => {
  const language = toAppLanguage(value)
  document.documentElement.lang = language
  rememberLanguage(language)
})

// The catalogs are bundled, so this completes at once and the first render already has its texts.
void i18next.use(initReactI18next).init({
  lng: rememberedLanguage(),
  fallbackLng: false,
  resources: { de: { translation: de }, en: { translation: en } },
  initAsync: false,
  interpolation: {
    prefix: '{',
    suffix: '}',
    // React escapes what it renders.
    escapeValue: false,
  },
  // A wording changed in Settings replaces the German catalog while the app is open; what is on screen follows.
  react: { bindI18nStore: 'added' },
})

/** Shows the app in this language from now on, and remembers it for the sign-in screen. */
export function applyLanguage(language: AppLanguage): void {
  if (i18next.language !== language) void i18next.changeLanguage(language)
}
