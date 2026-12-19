import { account } from './account'
import { auditExport } from './auditExport'
import { desktop } from './desktop'
import { failure } from './failure'
import { files } from './files'
import { glossary } from './glossary'
import { history } from './history'
import { orders } from './orders'
import { production } from './production'
import { productForms } from './productForms'
import { productionSheet } from './productionSheet'
import { products } from './products'
import { settings } from './settings'
import { shared } from './shared'
import { stampStock } from './stampStock'
import { stock } from './stock'
import { textileStock } from './textileStock'
import { timeLogs } from './timeLogs'

/**
 * Every English text of the app, one file per area. These files define the
 * keys: a text's key is its path from here (`account.profile.language`).
 */
export const en = { account, auditExport, desktop, failure, files, glossary, history, orders, production, productForms, productionSheet, products, settings, shared, stampStock, stock, textileStock, timeLogs } as const
