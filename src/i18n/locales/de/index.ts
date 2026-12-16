import type { Translated } from '../../catalog'
import type { en } from '../en'
import { account } from './account'
import { glossary } from './glossary'
import { orders } from './orders'
import { products } from './products'
import { shared } from './shared'

/** Every German text the app ships with, under the keys the English files define. */
export const de = { account, glossary, orders, products, shared } satisfies Translated<typeof en>
