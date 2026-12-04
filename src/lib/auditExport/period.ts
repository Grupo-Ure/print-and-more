/**
 * The days a business audit export covers: whole days, both inclusive, as
 * `YYYY-MM-DD`. The database reads an entry's day in the shop's time zone.
 */
export type AuditExportPeriod = { from: string; to: string }

/** The calendar year before this one — what an auditor usually asks for, and what the page starts with. */
export function previousCalendarYear(): AuditExportPeriod {
  const year = new Date().getFullYear() - 1
  return { from: `${year}-01-01`, to: `${year}-12-31` }
}

/** Both ends set, and the start on or before the end. */
export function isCompletePeriod({ from, to }: AuditExportPeriod): boolean {
  // `YYYY-MM-DD` strings sort as the dates they name.
  return from !== '' && to !== '' && from <= to
}
