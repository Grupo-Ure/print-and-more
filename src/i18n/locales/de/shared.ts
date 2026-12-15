import type { Translated } from '../../catalog'
import type { shared as english } from '../en/shared'

export const shared = {
  date: {
    today: 'Heute',
    tomorrow: 'Morgen',
    yesterday: 'Gestern',
  },
} satisfies Translated<typeof english>
