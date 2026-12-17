import { useState, type ReactNode } from 'react'
import { RotateCcw } from 'lucide-react'
import type { HistoryFeedFilter, HistoryFeedRow, HistoryRecord } from '../services/historyService'
import { useWording } from '../i18n/useWording'
import { useHistoryFeed } from '../queries/historyQueries'
import { useIsAdmin, useUsers } from '../queries/userQueries'
import { useSupabaseSession } from '../hooks/useSupabaseSession'
import { useNavigation } from '../context/navigation.context'
import { HISTORY_EVENTS } from '../lib/historyEventLabels'
import { historyFileName, historyMeta, stockItemLabel } from '../lib/historySentences'
import { shortProductNumber } from '../lib/productShared'
import { Login } from '../components/Login'
import { AccessDenied } from '../components/AccessDenied'
import { FilterBar } from '../components/LogText'
import { HistoryEntryLine } from '../components/HistoryEntryLine'
import { NextPageSentinel } from '../components/NextPageSentinel'
import { DateRangeFilter } from '../components/fields/DateRangeFilter'
import { EmployeeCombobox } from '../components/fields/EmployeeCombobox'
import { HistoryEventCombobox } from '../components/fields/HistoryEventCombobox'
import { HistoryRecordCombobox } from '../components/fields/HistoryRecordCombobox'
import { Button } from '../components/ui/button'
import { TEST_IDS } from '@e2e/support/testIds'

const IDS = TEST_IDS.historyPage
const FILTER_IDS = IDS.filters

/** The filter as the page holds it: the record whole, so its picker can name it. */
type PageFilter = HistoryFeedFilter & { record: HistoryRecord | null }

const NO_FILTER: PageFilter = { from: '', to: '', userId: null, event: null, record: null, productId: null }

/**
 * The whole history, for admins: every entry, whatever it concerns — the
 * order entries every employee sees on the order's History tab, and the
 * customer entries and stock bookings that have no order to be shown on.
 * Newest first, a page at a time, narrowed in the database by date range,
 * person, event and record. The database is what limits the entries without
 * an order to admins; the gate here only spares an employee an empty page.
 */
export function HistoryPage() {
  const { t } = useWording()
  const { session, loading } = useSupabaseSession()
  const { isAdmin, isLoading: roleLoading } = useIsAdmin()

  if (loading) return null
  if (!session) return <Login />
  if (roleLoading) return null
  if (!isAdmin) return <AccessDenied description={t('history.adminOnly')} />
  return <HistoryFeed />
}

function HistoryFeed() {
  const { t } = useWording()
  const [filter, setFilter] = useState<PageFilter>(NO_FILTER)
  const feed = useHistoryFeed(filter)
  const { data: users } = useUsers()
  const { navigate, setActiveOrder, openProductInOrders } = useNavigation()

  const staffById = new Map((users ?? []).map(user => [user.id, user.name ?? user.id]))
  const entries = feed.data?.pages.flat() ?? []
  const isFiltered =
    filter.from !== '' || filter.to !== '' || filter.userId !== null || filter.event !== null || filter.record !== null

  const openOrder = (orderId: string) => {
    setActiveOrder(orderId)
    navigate('orders')
  }

  return (
    <main data-testid={IDS.root} aria-label={t('glossary.term.history')} className="flex h-full flex-col gap-3 p-3">
      <FilterBar label={t('history.filter')}>
        <DateRangeFilter
          from={filter.from}
          to={filter.to}
          onChange={range => setFilter(prev => ({ ...prev, ...range }))}
          testId={FILTER_IDS.dateRange}
          calendarTestId={FILTER_IDS.dateRangeCalendar}
        />
        <EmployeeCombobox
          value={filter.userId}
          onChange={user => setFilter(prev => ({ ...prev, userId: user?.id ?? null }))}
          emptyLabel={t('history.everyone')}
          testId={FILTER_IDS.user}
          emptyOptionTestId={FILTER_IDS.userAll}
          userOptionTestId={FILTER_IDS.userOption}
        />
        <HistoryEventCombobox
          options={HISTORY_EVENTS}
          value={filter.event}
          onChange={event => setFilter(prev => ({ ...prev, event }))}
          testId={FILTER_IDS.event}
          emptyOptionTestId={FILTER_IDS.eventAll}
          optionTestId={FILTER_IDS.eventOption}
        />
        <HistoryRecordCombobox
          value={filter.record}
          onChange={record => setFilter(prev => ({ ...prev, record }))}
          testId={FILTER_IDS.record}
          searchTestId={FILTER_IDS.recordSearch}
          emptyOptionTestId={FILTER_IDS.recordAll}
          optionTestId={FILTER_IDS.recordOption}
        />
        {isFiltered && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-muted-foreground"
            data-testid={FILTER_IDS.clear}
            onClick={() => setFilter(NO_FILTER)}
          >
            <RotateCcw />
            {t('shared.action.clearFilter')}
          </Button>
        )}
      </FilterBar>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {feed.isLoading && <p className="text-sm text-muted-foreground">{t('shared.loading')}</p>}
        {feed.isError && <p className="text-sm text-destructive">{t('history.notLoaded')}</p>}
        {feed.isSuccess && entries.length === 0 && !isFiltered && (
          <p data-testid={IDS.empty} className="text-sm text-muted-foreground">{t('history.empty')}</p>
        )}
        {feed.isSuccess && entries.length === 0 && isFiltered && (
          <p data-testid={IDS.noMatch} className="text-sm text-muted-foreground">{t('history.noMatch')}</p>
        )}
        {entries.length > 0 && (
          <ul data-testid={IDS.list} className="divide-y divide-border">
            {entries.map(entry => (
              <HistoryEntryLine
                key={entry.id}
                entry={entry}
                productLabel={entry.products ? shortProductNumber(entry.products.product_number) : null}
                productId={entry.products && !entry.products.is_cancelled ? entry.product_id : null}
                staffById={staffById}
                onOpenProduct={productId => entry.order_id && openProductInOrders(entry.order_id, productId)}
                record={<EntryRecord entry={entry} onOpenOrder={openOrder} />}
                testId={IDS.item}
              />
            ))}
          </ul>
        )}
        <NextPageSentinel
          hasNextPage={feed.hasNextPage}
          isFetchingNextPage={feed.isFetchingNextPage}
          fetchNextPage={feed.fetchNextPage}
        />
      </div>
    </main>
  )
}

/**
 * What an entry concerns, named the way the shop knows it: the order by its
 * number (a link that opens it), else the customer, the stock item or the file.
 * An entry about a product or a file of an order names the order — the
 * sentence names the product.
 */
function EntryRecord({ entry, onOpenOrder }: { entry: HistoryFeedRow; onOpenOrder: (orderId: string) => void }) {
  const { t } = useWording()
  const orderId = entry.order_id
  if (orderId && entry.orders) {
    return (
      <button
        type="button"
        title={t('history.openOrder')}
        data-testid={IDS.record}
        data-record-kind="order"
        className="cursor-pointer font-medium text-sky-600 hover:underline dark:text-sky-400"
        onClick={() => onOpenOrder(orderId)}
      >
        {t('history.record.order', { number: entry.orders.order_number })}
      </button>
    )
  }
  if (entry.customers) return <RecordText kind="customer">{entry.customers.name}</RecordText>
  if (entry.stamp_model_id || entry.textile_variant_id) return <RecordText kind="stockItem">{stockItemLabel(t, entry)}</RecordText>
  if (entry.file_id) {
    return <RecordText kind="file">{entry.files?.display_name ?? historyFileName(t, historyMeta(entry))}</RecordText>
  }
  return null
}

function RecordText({ kind, children }: { kind: string; children: ReactNode }) {
  return (
    <span data-testid={IDS.record} data-record-kind={kind} className="font-medium">
      {children}
    </span>
  )
}
