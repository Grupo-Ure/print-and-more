import type { TFunction } from 'i18next'

/**
 * Display names of the email templates (`supabase/functions/send-email/templates/<name>`),
 * shared by the order's Emails tab, its history and Settings → Emails. A feature that adds a
 * template adds its label here; a template without one shows its folder name.
 */
export function emailTemplateLabel(t: TFunction, template: string): string {
  switch (template) {
    case 'test-message':
      return t('shared.emailTemplate.testMessage')
    case 'approval-request':
      return t('glossary.term.approvalRequest')
    case 'approval-decided':
      return t('shared.emailTemplate.approvalDecided')
    case 'approval-withdrawn':
      return t('shared.emailTemplate.approvalWithdrawn')
    case 'approval-expired':
      return t('shared.emailTemplate.approvalExpired')
    case 'backup-missing':
      return t('shared.emailTemplate.backupMissing')
    case 'backup-undelivered':
      return t('shared.emailTemplate.backupUndelivered')
    default:
      return template
  }
}
