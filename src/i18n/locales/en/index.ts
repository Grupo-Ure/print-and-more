import { account } from './account'
import { glossary } from './glossary'
import { orders } from './orders'
import { shared } from './shared'

/**
 * Every English text of the app, one file per area. These files define the
 * keys: a text's key is its path from here (`account.profile.language`).
 */
export const en = { account, glossary, orders, shared } as const
