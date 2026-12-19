import type { DragEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { fileService } from '../services/fileService'
import { productService } from '../services/productService'
import type { FileRow, FileRole } from '../services/fileService'
import { useToast } from '../components/Toast'
import { fileKeys } from '../queries/fileQueries'
import { productKeys } from '../queries/productQueries'
import { useWording } from '../i18n/useWording'
import { failureMessage } from '../lib/failureMessage'

const DEFAULT_ROLE: FileRole = 'PRODUCTION_FILE'

/**
 * Links files to an order by their real disk path (via the Electron bridge):
 * shared by OrderFiles and the textile batch editor's artwork picker. Every
 * link refreshes the order's file list wherever it is shown (the database
 * records it, FILE_ADDED); failures surface as error toasts.
 *
 * With a `productId` (the product's Files tab) each file is attached to that
 * product as well, so it shows among the product's own files at once.
 */
export function useFileLinking(orderId: string, productId: string | null = null) {
  const { t } = useWording()
  const { showError, showSuccess } = useToast()
  const queryClient = useQueryClient()

  const linkPaths = async (items: { name: string; path: string }[]): Promise<FileRow[]> => {
    const added: FileRow[] = []
    for (const item of items) {
      try {
        const data = await fileService.createFile({
          order_id: orderId,
          display_name: item.name,
          path: item.path,
          role: DEFAULT_ROLE,
        })
        if (productId) await productService.assignFileToProduct(productId, data.id)
        added.push(data)
      } catch (err) {
        showError(failureMessage(err, t('files.failed.add')))
        break
      }
    }
    if (added.length > 0) {
      showSuccess(t('files.link.done', { count: added.length }))
      void queryClient.invalidateQueries({ queryKey: fileKeys.byOrderId(orderId) })
      if (productId) void queryClient.invalidateQueries({ queryKey: productKeys.filesByOrderId(orderId) })
    }
    return added
  }

  /** Native multi-file picker → link everything picked. */
  const pickAndLink = async (): Promise<FileRow[]> => {
    if (!window.pam) {
      showError(t('files.desktopOnly.link'))
      return []
    }
    const picked = await window.pam.pickFiles(t('desktop.dialog.pickFiles'))
    return linkPaths(
      picked.map(filePath => ({
        name: filePath.replace(/\\/g, '/').split('/').pop() ?? filePath,
        path: filePath,
      })),
    )
  }

  /** Dropped File objects → real paths → link them. */
  const linkDropped = async (e: DragEvent): Promise<FileRow[]> => {
    if (!window.pam) {
      showError(t('files.desktopOnly.linkDropped'))
      return []
    }
    const native = window.pam
    return linkPaths(
      Array.from(e.dataTransfer.files)
        .map(item => ({ name: item.name, path: native.getPathForFile(item) }))
        .filter(item => item.path),
    )
  }

  return { pickAndLink, linkDropped }
}
