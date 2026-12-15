import { useState } from 'react'
import { Download, Loader2 } from 'lucide-react'
import type { Wording } from '../i18n'
import { useWording } from '../i18n/useWording'
import { useIsAdmin } from '../queries/userQueries'
import { useAuditExport } from '../queries/auditExportQueries'
import { useSupabaseSession } from '../hooks/useSupabaseSession'
import { ALL_AUDIT_EXPORT_GROUPS, AUDIT_EXPORT_GROUPS, type AuditExportGroup } from '../lib/auditExport/groups'
import { isCompletePeriod, previousCalendarYear, type AuditExportPeriod } from '../lib/auditExport/period'
import type { AuditExportDocument, AuditExportStatement } from '../lib/auditExport/document'
import { auditExportJson } from '../lib/auditExport/json'
import { auditExportArchive } from '../lib/auditExport/archive'
import { renderAuditExport } from '../lib/auditExport/pdf'
import { auditExportFileName } from '../lib/auditExport/fileName'
import { saveFile } from '../lib/auditExport/saveFile'
import { Login } from '../components/Login'
import { AccessDenied } from '../components/AccessDenied'
import { useToast } from '../components/Toast'
import { SettingRow } from '../components/settings/SettingRow'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DateRangeFilter } from '../components/fields/DateRangeFilter'
import { TEST_IDS } from '@e2e/support/testIds'
import { failureMessage } from '../lib/failureMessage'

const IDS = TEST_IDS.auditExportPage

/** The oldest month the period reaches: the longest retention period the database accepts is 30 years. */
const EARLIEST_MONTH = new Date(new Date().getFullYear() - 30, 0)

/** The newest month the period reaches: nothing is recorded after today. */
const LATEST_MONTH = new Date()

/** One file format: how the page names it, and how it turns the document into the file's content. */
type FormatOption = {
  key: string
  label: string
  extension: string
  type: string
  build: (document: AuditExportDocument, wording: Wording) => BlobPart
}

/** The file formats the page offers. */
const FORMATS = [
  { key: 'json', label: 'JSON', extension: 'json', type: 'application/json', build: auditExportJson },
  {
    key: 'csv',
    label: 'CSV',
    extension: 'zip',
    type: 'application/zip',
    // A zip's bytes; the cast narrows fflate's array to the ArrayBuffer-backed one a Blob takes.
    build: document => auditExportArchive(document) as Uint8Array<ArrayBuffer>,
  },
  {
    key: 'pdf',
    label: 'PDF',
    extension: 'pdf',
    type: 'application/pdf',
    build: (document, wording) => renderAuditExport(document, wording).output('arraybuffer'),
  },
] as const satisfies readonly FormatOption[]

type AuditExportFormat = (typeof FORMATS)[number]['key']

/**
 * The business audit export, for admins: the shop's business records and
 * their transaction record for a period, as a file to hand to a tax auditor.
 * The database decides what is exported and refuses anyone but an admin; the
 * gate here only spares an employee a page that would fail.
 */
export function AuditExportPage() {
  const { session, loading } = useSupabaseSession()
  const { isAdmin, isLoading: roleLoading } = useIsAdmin()

  if (loading) return null
  if (!session) return <Login />
  if (roleLoading) return null
  if (!isAdmin) return <AccessDenied description="The business audit export requires an admin account." />
  return <AuditExportForm />
}

function AuditExportForm() {
  const { showError } = useToast()
  const wording = useWording()
  const exportDocument = useAuditExport()
  const [period, setPeriod] = useState<AuditExportPeriod>(previousCalendarYear)
  const [groups, setGroups] = useState<AuditExportGroup[]>(ALL_AUDIT_EXPORT_GROUPS)
  const [format, setFormat] = useState<AuditExportFormat>('json')
  const [statement, setStatement] = useState<AuditExportStatement | null>(null)

  const isNarrowed = groups.length < ALL_AUDIT_EXPORT_GROUPS.length
  const canExport = isCompletePeriod(period) && groups.length > 0 && !exportDocument.isPending

  const toggleGroup = (group: AuditExportGroup, isChecked: boolean) => {
    // Kept in the list's order, so the request names the groups as the statement will.
    setGroups(previous => ALL_AUDIT_EXPORT_GROUPS.filter(key => (key === group ? isChecked : previous.includes(key))))
  }

  const handleExport = async () => {
    const chosen = FORMATS.find(candidate => candidate.key === format) ?? FORMATS[0]
    try {
      const exported = await exportDocument.mutateAsync({ period, groups })
      saveFile({
        fileName: auditExportFileName(period, chosen.extension),
        content: chosen.build(exported, wording),
        type: chosen.type,
      })
      setStatement(exported.statement)
    } catch (error) {
      showError(failureMessage(error, 'The export could not be produced'))
    }
  }

  return (
    <main data-testid={IDS.root} className="flex w-full flex-col gap-3 p-3">
      <h1>Business Audit Export</h1>
      <p className="text-sm text-neutral-500">
        The business records and their transaction record for a period, as a file to hand to a tax auditor. Every
        order a transaction in the period belongs to is exported whole, as it stands today.
      </p>

      <section className="rounded-md border border-neutral-200">
        <SettingRow title="Period" description="Whole days, both included, in the shop's time zone.">
          <DateRangeFilter
            required
            captionLayout="dropdown"
            startMonth={EARLIEST_MONTH}
            endMonth={LATEST_MONTH}
            from={period.from}
            to={period.to}
            onChange={setPeriod}
            testId={IDS.period}
            calendarTestId={IDS.periodCalendar}
          />
        </SettingRow>

        <div className="border-b border-neutral-200 px-4 py-3">
          <h2 className="font-semibold">Transactions</h2>
          <p className="text-xs text-neutral-500 desktop:text-sm">
            The groups of the transaction list to export. Leaving one out narrows the export, and the file says so.
          </p>
          <div className="mt-3 grid grid-cols-1 gap-2 desktop:grid-cols-3">
            {AUDIT_EXPORT_GROUPS.map(group => (
              <label
                key={group.key}
                className="flex cursor-pointer items-start gap-2.5 rounded-sm px-2.5 py-2 hover:bg-muted"
              >
                <Checkbox
                  className="mt-0.5"
                  data-testid={IDS.group}
                  data-group={group.key}
                  checked={groups.includes(group.key)}
                  onCheckedChange={checked => toggleGroup(group.key, checked === true)}
                />
                <span className="min-w-0">
                  <span className="block text-sm font-medium">{group.label}</span>
                  <span className="block text-xs text-neutral-500">{group.description}</span>
                </span>
              </label>
            ))}
          </div>
          {isNarrowed && (
            <p data-testid={IDS.narrowed} className="mt-2 text-xs text-neutral-600 desktop:text-sm">
              Narrowed export: the file states which groups were left out.
            </p>
          )}
        </div>

        <SettingRow
          title="Format"
          description="JSON holds the whole document in one file. CSV is one table per kind of record, with the statement, in a .zip archive. PDF is the readable account: the statement and every transaction, worded as on the History page."
        >
          <div className="flex shrink-0 gap-1">
            {FORMATS.map(candidate => (
              <Button
                key={candidate.key}
                type="button"
                size="sm"
                variant={format === candidate.key ? 'default' : 'outline'}
                aria-pressed={format === candidate.key}
                data-testid={IDS.format}
                data-format={candidate.key}
                onClick={() => setFormat(candidate.key)}
              >
                {candidate.label}
              </Button>
            ))}
          </div>
        </SettingRow>
      </section>

      <div className="flex items-center gap-3">
        <Button data-testid={IDS.exportButton} disabled={!canExport} onClick={() => void handleExport()}>
          {exportDocument.isPending ? <Loader2 className="animate-spin" /> : <Download />}
          Export
        </Button>
        {statement && <ExportResult statement={statement} />}
      </div>
    </main>
  )
}

/** What the last file held: its entries and the records they named. */
function ExportResult({ statement }: { statement: AuditExportStatement }) {
  const { counts } = statement
  return (
    <p data-testid={IDS.result} data-entries={counts.entries} className="text-sm text-neutral-600">
      Exported {countOf(counts.entries, 'transaction', 'transactions')}, {countOf(counts.orders, 'order', 'orders')},{' '}
      {countOf(counts.customers, 'customer', 'customers')}.
    </p>
  )
}

function countOf(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`
}
