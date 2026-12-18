import { CheckCircle2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useWording } from '../../i18n/useWording'
import { CopyReorderButton } from './CopyReorderButton'
import { StockTable, type StockColumn } from './StockTable'
import { TEST_IDS } from '@e2e/support/testIds'

type ReorderListDialogProps<Row> = {
  open: boolean
  onOpenChange: (open: boolean) => void
  rows: Row[]
  isLoading: boolean
  error: string | null
  columns: StockColumn<Row>[]
  rowKey: (row: Row) => string
  /** Pipe-separated plain-text export for ordering by e-mail/phone. */
  clipboardText: string
}

/** Reorder list shared by the stock pages, shown as a dialog over the stock table. */
export function ReorderListDialog<Row>({
  open,
  onOpenChange,
  rows,
  isLoading,
  error,
  columns,
  rowKey,
  clipboardText,
}: ReorderListDialogProps<Row>) {
  const { t } = useWording()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="flex max-h-[85vh] flex-col sm:max-w-4xl"
        data-testid={TEST_IDS.stock.reorderDialog.root}
      >
        <DialogHeader>
          <DialogTitle>{t('stock.reorder.title')}</DialogTitle>
          <DialogDescription>{t('stock.reorder.text')}</DialogDescription>
        </DialogHeader>

        {error && <p className="text-sm text-destructive">{error}</p>}
        {isLoading && <p className="text-sm text-muted-foreground">{t('shared.loading')}</p>}

        {!isLoading && !error && rows.length === 0 && (
          <div className="flex min-h-32 items-center justify-center gap-2 rounded-lg border border-dashed p-6">
            <CheckCircle2 className="size-4 shrink-0 text-green-500" />
            <p className="text-sm font-medium text-green-500">{t('stock.reorder.nothing')}</p>
          </div>
        )}

        {rows.length > 0 && (
          <>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">
                {t('stock.reorder.count', { count: rows.length })}
              </p>
              <CopyReorderButton clipboardText={clipboardText} disabled={isLoading} />
            </div>
            <StockTable
              columns={columns}
              rows={rows}
              rowKey={rowKey}
              scroll="self"
              className="max-h-[60vh]"
            />
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
