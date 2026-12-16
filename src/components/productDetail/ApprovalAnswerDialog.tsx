import { useState } from 'react'
import type { ApprovalDecision, ApprovalRequest } from '../../services/approvalRequestService'
import { useSettleApprovalRequest } from '../../queries/approvalQueries'
import { useWording } from '../../i18n/useWording'
import { Button } from '../ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../ui/dialog'
import { Label } from '../ui/label'
import { Textarea } from '../ui/textarea'
import { useToast } from '../Toast'
import { TEST_IDS } from '@e2e/support/testIds'
import { failureMessage } from '../../lib/failureMessage'

const IDS = TEST_IDS.orders.productDetail.files.answerDialog

/**
 * Records the customer's answer to an open round by hand — the customer
 * called or walked in — with the same effect as the answer on their page.
 * A request for changes needs the note, as it does on that page; for an
 * approval it is optional.
 *
 * Mounted only while open, so every opening starts with an empty note.
 */
export function ApprovalAnswerDialog({
  orderId,
  productId,
  request,
  decision,
  onClose,
}: {
  orderId: string
  productId: string
  request: ApprovalRequest
  decision: ApprovalDecision
  onClose: () => void
}) {
  const { t } = useWording()
  const settle = useSettleApprovalRequest()
  const { showError } = useToast()
  const [note, setNote] = useState('')
  const isApproval = decision === 'APPROVED'
  const isNoteMissing = !isApproval && note.trim() === ''

  const handleSubmit = () => {
    settle.mutate(
      { requestId: request.id, orderId, productId, decision, note: note.trim() || null },
      {
        onSuccess: onClose,
        onError: cause => showError(failureMessage(cause, t('files.approvalAnswer.failed'))),
      },
    )
  }

  return (
    <Dialog open onOpenChange={open => !open && onClose()}>
      <DialogContent data-testid={IDS.root} data-decision={decision} className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isApproval
              ? t('files.approvalAnswer.approveTitle', { round: request.round })
              : t('files.approvalAnswer.changesTitle', { round: request.round })}
          </DialogTitle>
          <DialogDescription>
            {isApproval ? t('files.approvalAnswer.approveText') : t('files.approvalAnswer.changesText')}
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={IDS.note}>
            {isApproval ? t('files.approvalAnswer.approveNote') : t('files.approvalAnswer.changesNote')}
          </Label>
          <Textarea
            id={IDS.note}
            data-testid={IDS.note}
            value={note}
            maxLength={2000}
            onChange={event => setNote(event.target.value)}
          />
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" data-testid={IDS.cancel} onClick={onClose}>
            {t('shared.action.cancel')}
          </Button>
          <Button
            type="button"
            data-testid={IDS.submit}
            disabled={isNoteMissing || settle.isPending}
            onClick={handleSubmit}
          >
            {isApproval ? t('files.approval.approve') : t('files.approval.requestChanges')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
