import 'i18next'
import type { en } from './locales/en'

/** Types `t`: only keys of the catalog, and the values their placeholders need. */
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en }
    interpolationPrefix: '{'
    interpolationSuffix: '}'
  }
}
