import type { Translated } from '../../catalog'
import type { en } from '../en'
import { account } from './account'
import { auditExport } from './auditExport'
import { files } from './files'
import { glossary } from './glossary'
import { history } from './history'
import { orders } from './orders'
import { production } from './production'
import { productForms } from './productForms'
import { productionSheet } from './productionSheet'
import { products } from './products'
import { shared } from './shared'
import { timeLogs } from './timeLogs'

/** Every German text the app ships with, under the keys the English files define. */
export const de = { account, auditExport, files, glossary, history, orders, production, productForms, productionSheet, products, shared, timeLogs } satisfies Translated<typeof en>
