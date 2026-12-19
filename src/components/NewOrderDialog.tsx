import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Replace } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { TEST_IDS } from '@e2e/support/testIds'
import { useCreateOrder } from '../queries/orderQueries'
import { useInfiniteCustomers } from '../queries/customerQueries'
import { useOrderWorkspace } from '../context/order.context'
import { useOrderSelection } from '../hooks/useOrderSelection'
import { defaultOrderDeadline } from '../lib/formatDate'
import type { Customer } from '../types/database'
import { useWording } from '../i18n/useWording'
import { describeFailure } from '../lib/failureMessage'

export function NewOrderDialog() {
  const { t } = useWording()
  const [open, setOpen] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [searchInput, setSearchInput] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  const { openCustomerDialog } = useOrderWorkspace()
  const { setActiveOrder } = useOrderSelection()
  const createOrder = useCreateOrder()
  const IDS = TEST_IDS.orders.newOrderDialog

  useEffect(() => {
    if (!open) {
      setSelectedCustomer(null)
      setSearchInput('')
      setDebouncedQuery('')
      createOrder.reset()
    }
    // createOrder is intentionally omitted — useMutation returns a new object every render,
    // which would cause an infinite loop. createOrder.reset is a stable method.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedQuery(searchInput), 300)
    return () => clearTimeout(timer)
  }, [searchInput])

  const handleSubmit = async () => {
    if (!selectedCustomer) return
    try {
      // order_number and payment_method come from DB defaults; the client omits them.
      // Every order has a deadline; a new one starts a week out (`defaultOrderDeadline`).
      const payload = {
        customer_id: selectedCustomer.id,
        status: 'QUOTE',
        deadline: defaultOrderDeadline(),
        delivery: 'PICKUP',
        priority: 'NORMAL',
      } as Parameters<typeof createOrder.mutateAsync>[0]
      const order = await createOrder.mutateAsync(payload)
      setActiveOrder(order.id)
      setOpen(false)
    } catch {
      // mutation error surfaces via createOrder.error below
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger asChild>
          <Button
            type="button"
            data-testid={TEST_IDS.orders.sidebar.newOrderButton}
            className="h-10 w-full rounded-none text-base desktop:h-16 desktop:text-2xl"
          >
            <Plus strokeWidth={4} />
            {t('orders.list.newOrder')}
          </Button>
        </DialogTrigger>
        <DialogContent className="max-w-md p-4" data-testid={IDS.root}>
          <DialogHeader>
            <DialogTitle>{t('orders.list.newOrder')}</DialogTitle>
          </DialogHeader>

          {createOrder.error && (
            <p data-testid={IDS.error} className="text-destructive">
              {describeFailure(createOrder.error, t('orders.new.failed'))}
            </p>
          )}

          <section className="flex flex-col gap-2 px-2">
            <h2 className="uppercase tracking-[0.06em] text-muted-foreground">
              {t('glossary.term.customer')}
            </h2>

            {selectedCustomer == null ? (
              <>
                <Input
                  type="search"
                  placeholder={t('orders.new.searchCustomer')}
                  data-testid={IDS.customerSearch}
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  autoFocus
                />
                <CustomerList query={debouncedQuery} onSelect={setSelectedCustomer} />
                <Button
                  type="button"
                  data-testid={IDS.newCustomer}
                  onClick={() => openCustomerDialog(null, { onSaved: setSelectedCustomer })}
                >
                  <Plus className="size-3.5" />
                  {t('orders.customer.new')}
                </Button>
              </>
            ) : (
              <div
                data-testid={IDS.selectedCustomer}
                data-customer-id={selectedCustomer.id}
                className="flex items-start justify-between gap-3 rounded-md bg-muted p-3"
              >
                <div className="min-w-0">
                  <h2 className="truncate">{selectedCustomer.name}</h2>
                  <h3 className="truncate">
                    {selectedCustomer.email || selectedCustomer.phone || '—'}
                  </h3>
                </div>
                <div className="flex shrink-0 flex-col gap-1">
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    data-testid={IDS.editCustomer}
                    onClick={() => openCustomerDialog(selectedCustomer, { onSaved: setSelectedCustomer })}
                  >
                    <Pencil className="size-3" />
                    {t('shared.action.edit')}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    data-testid={IDS.changeCustomer}
                    onClick={() => setSelectedCustomer(null)}
                  >
                    <Replace className="size-3" />
                    {t('orders.new.changeCustomer')}
                  </Button>
                </div>
              </div>
            )}
          </section>

          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              data-testid={IDS.cancel}
              onClick={() => setOpen(false)}
              disabled={createOrder.isPending}
            >
              {t('shared.action.cancel')}
            </Button>
            <Button
              type="button"
              data-testid={IDS.submit}
              onClick={() => void handleSubmit()}
              disabled={!selectedCustomer || createOrder.isPending}
            >
              {createOrder.isPending ? t('orders.new.submitting') : t('orders.new.submit')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  )
}

function CustomerList({ query, onSelect }: { query: string; onSelect: (customer: Customer) => void }) {
  const { t } = useWording()
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetching,
    isFetchingNextPage,
  } = useInfiniteCustomers(query)
  const results = useMemo(() => (data?.pages.flat() ?? []) as Customer[], [data])

  const [scrollEl, setScrollEl] = useState<HTMLDivElement | null>(null)
  const [sentinelEl, setSentinelEl] = useState<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!scrollEl || !sentinelEl) return
    const observer = new IntersectionObserver(
      entries => {
        if (entries[0]?.isIntersecting && hasNextPage && !isFetchingNextPage) {
          void fetchNextPage()
        }
      },
      { root: scrollEl, rootMargin: '50px' },
    )
    observer.observe(sentinelEl)
    return () => observer.disconnect()
  }, [scrollEl, sentinelEl, hasNextPage, isFetchingNextPage, fetchNextPage])

  return (
    <div ref={setScrollEl} className="max-h-80 overflow-y-auto rounded-md">
      {isFetching && !isFetchingNextPage && (
        <p className="px-3 py-2 text-xs text-muted-foreground">{t('orders.new.searching')}</p>
      )}
      {!isFetching && results.length === 0 && (
        <p className="px-3 py-2 text-xs text-muted-foreground">{t('orders.new.noResults')}</p>
      )}
      {results.map(customer => (
        <button
          key={customer.id}
          type="button"
          data-testid={TEST_IDS.orders.newOrderDialog.customerOption}
          data-customer-id={customer.id}
          onClick={() => onSelect(customer)}
          className={cn(
            'block w-full border-b border-gray-300 px-3 py-2 text-left text-sm hover:bg-muted',
            'last:border-b-0',
          )}
        >
          <h2 className="font-medium">{customer.name}</h2>
          <h3 className="mt-0.5 text-xs text-muted-foreground">
            {customer.email || customer.phone || '—'}
          </h3>
        </button>
      ))}
      <div ref={setSentinelEl} />
      {isFetchingNextPage && (
        <p className="px-3 py-2 text-xs text-muted-foreground">{t('orders.new.loadingMore')}</p>
      )}
    </div>
  )
}
