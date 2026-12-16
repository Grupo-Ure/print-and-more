import { account } from './account'
import { glossary } from './glossary'
import { shared } from './shared'

/**
 * Every English text of the app, one file per area. These files define the
 * keys: a text's key is its path from here (`account.profile.language`).
 */
export const en = { account, glossary, shared } as const
