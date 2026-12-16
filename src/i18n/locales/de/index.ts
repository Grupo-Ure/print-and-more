import type { Translated } from '../../catalog'
import type { en } from '../en'
import { account } from './account'
import { files } from './files'
import { glossary } from './glossary'
import { orders } from './orders'
import { products } from './products'
import { shared } from './shared'
import { timeLogs } from './timeLogs'

/** Every German text the app ships with, under the keys the English files define. */
export const de = { account, files, glossary, orders, products, shared, timeLogs } satisfies Translated<typeof en>
