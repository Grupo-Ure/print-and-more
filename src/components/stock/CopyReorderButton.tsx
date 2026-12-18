import { Copy } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useWording } from '../../i18n/useWording'
import { useToast } from '../Toast'

type CopyReorderButtonProps = {
  /** Pipe-separated plain-text export for ordering by e-mail/phone. */
  clipboardText: string
  disabled?: boolean
}

/**
 * "Copy to clipboard" affordance of the reorder list, shared by both stock
 * pages. Reports the outcome as a toast, like the copy actions in the orders
 * header.
 */
export function CopyReorderButton({ clipboardText, disabled }: CopyReorderButtonProps) {
  const { t } = useWording()
  const { showError, showSuccess } = useToast()

  const copyToClipboard = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(clipboardText)
      showSuccess(t('stock.reorder.copied'))
    } catch {
      showError(t('stock.reorder.notCopied'))
    }
  }

  return (
    <Button type="button" variant="outline" onClick={() => void copyToClipboard()} disabled={disabled}>
      <Copy />
      {t('stock.reorder.copy')}
    </Button>
  )
}
