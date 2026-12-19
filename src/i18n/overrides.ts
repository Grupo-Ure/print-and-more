import i18next from 'i18next'
import { de } from './locales/de'
import { en } from './locales/en'

/** One text of the app as the catalog ships it: its key, the area it belongs to, and its wording in both languages. */
export type CatalogText = { key: string; area: string; english: string; german: string }

/** A German wording set in Settings for one key. */
export type WordingOverride = { key: string; german: string }

/**
 * The sign-in screen keeps the wording the app ships with: it is shown before
 * anyone has signed in, when no override can be read.
 */
const FIXED_PREFIXES = ['account.signIn.']

type CatalogNode = { readonly [name: string]: string | CatalogNode }

function collect(english: CatalogNode, german: CatalogNode, path: string[], area: string, into: CatalogText[]): void {
  for (const [name, value] of Object.entries(english)) {
    const translated = german[name]
    if (typeof value === 'string') {
      into.push({ key: [...path, name].join('.'), area, english: value, german: typeof translated === 'string' ? translated : '' })
    } else if (typeof translated === 'object') {
      collect(value, translated, [...path, name], area, into)
    }
  }
}

function catalogTexts(): CatalogText[] {
  const texts: CatalogText[] = []
  for (const [area, group] of Object.entries(en as CatalogNode)) {
    const translated = (de as CatalogNode)[area]
    if (typeof group === 'object' && typeof translated === 'object') collect(group, translated, [area], area, texts)
  }
  return texts
}

/** Whether Settings may change the German of this key. */
function isAdjustable(key: string): boolean {
  return !FIXED_PREFIXES.some(prefix => key.startsWith(prefix))
}

/** Every text whose German Settings may change, in the catalog's order. */
export const ADJUSTABLE_TEXTS: readonly CatalogText[] = catalogTexts().filter(text => isAdjustable(text.key))

const ADJUSTABLE_KEYS: ReadonlySet<string> = new Set(ADJUSTABLE_TEXTS.map(text => text.key))

/** The catalog's areas that hold an adjustable text, in the catalog's order. */
export const ADJUSTABLE_AREAS = [...new Set(ADJUSTABLE_TEXTS.map(text => text.area))] as (keyof typeof en)[]

/** The names a text takes in curly brackets, each once, sorted: what a German wording must keep. */
export function placeholdersOf(text: string): string[] {
  return [...new Set([...text.matchAll(/\{(\w+)\}/g)].map(match => match[1]))].sort()
}

function setText(bundle: Record<string, unknown>, key: string, text: string): void {
  const path = key.split('.')
  let node = bundle
  for (const name of path.slice(0, -1)) node = node[name] as Record<string, unknown>
  node[path[path.length - 1]] = text
}

/**
 * Lays the overrides over the German catalog, for everything the app words
 * from now on. The German is rebuilt from the shipped catalog each time, so a
 * text that was put back reads as shipped again; an override of a key the
 * catalog does not have, or of a fixed one, is ignored.
 */
export function applyOverrides(overrides: readonly WordingOverride[]): void {
  const german = structuredClone(de) as Record<string, unknown>
  for (const override of overrides) {
    if (ADJUSTABLE_KEYS.has(override.key)) setText(german, override.key, override.german)
  }
  i18next.addResourceBundle('de', 'translation', german, true, true)
}
