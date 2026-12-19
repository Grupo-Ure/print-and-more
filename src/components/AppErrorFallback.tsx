import type { FallbackRender } from '@sentry/react'
import { useWording } from '../i18n/useWording'
import { Button } from './ui/button'

/**
 * Last-resort screen rendered by the root Sentry.ErrorBoundary when a render
 * error escapes every other boundary. The error has already been reported by
 * the time this renders; `eventId` lets the user quote it to support. The
 * error's own text is never shown: it is not the app's to word.
 */
export function AppErrorFallback({ eventId, resetError }: Parameters<FallbackRender>[0]) {
  const { t } = useWording()
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-4 bg-background px-6 text-center text-foreground">
      <h1>{t('shared.crash.title')}</h1>
      <p className="max-w-md text-muted-foreground">{t('shared.crash.text')}</p>
      {eventId && <p className="text-xs text-muted-foreground">{t('shared.crash.errorId', { id: eventId })}</p>}
      <div className="flex gap-2">
        <Button variant="outline" onClick={resetError}>
          {t('shared.crash.tryAgain')}
        </Button>
        <Button onClick={() => window.location.reload()}>{t('shared.crash.reload')}</Button>
      </div>
    </div>
  )
}
