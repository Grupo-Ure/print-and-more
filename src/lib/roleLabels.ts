import type { TFunction } from 'i18next'
import { glossaryLabel } from '../i18n/glossary'
import type { UserRole } from '../types/database'

export function roleLabel(t: TFunction, role: UserRole): string {
  return glossaryLabel(t, 'role', role)
}
