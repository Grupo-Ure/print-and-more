import type { TFunction } from 'i18next'
import { glossaryLabel } from '../i18n/glossary'

export const DEPARTMENT_ABBREVIATIONS: Record<string, string> = {
  LFP: 'LFP',
  COPYSHOP: 'CP',
  TEXTILE: 'TX',
  STAMP: 'ST',
  LASER_ENGRAVING: 'LA',
  OTHER: 'OT',
}

export function departmentAbbreviation(department: string): string {
  return DEPARTMENT_ABBREVIATIONS[department] ?? department
}

export function departmentLabel(t: TFunction, department: string): string {
  return glossaryLabel(t, 'department', department)
}
