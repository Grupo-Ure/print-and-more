import { account } from './account'
import { glossary } from './glossary'
import { orders } from './orders'
import { products } from './products'
import { shared } from './shared'
import { timeLogs } from './timeLogs'

/**
 * Every English text of the app, one file per area. These files define the
 * keys: a text's key is its path from here (`account.profile.language`).
 */
export const en = { account, glossary, orders, products, shared, timeLogs } as const
