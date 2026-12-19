import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { useWording } from '../i18n/useWording'
import { TEST_IDS } from '@e2e/support/testIds'

export type ConfirmOptions = {
  title: string
  description?: ReactNode
  confirmLabel?: string
  cancelLabel?: string
  destructive?: boolean
}

type ConfirmContextValue = {
  confirm: (options: ConfirmOptions) => Promise<boolean>
}

const ConfirmContext = createContext<ConfirmContextValue | null>(null)

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const { t } = useWording()
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolverRef = useRef<((confirmed: boolean) => void) | null>(null)

  const confirm = useCallback(
    (next: ConfirmOptions) =>
      new Promise<boolean>(resolve => {
        resolverRef.current?.(false)
        resolverRef.current = resolve
        setOptions(next)
      }),
    []
  )

  const settle = useCallback((confirmed: boolean) => {
    resolverRef.current?.(confirmed)
    resolverRef.current = null
    setOptions(null)
  }, [])

  const value = useMemo(() => ({ confirm }) satisfies ConfirmContextValue, [confirm])

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Dialog
        open={options !== null}
        onOpenChange={open => {
          if (!open) settle(false)
        }}
      >
        <DialogContent className="sm:max-w-md" data-testid={TEST_IDS.confirmDialog.root}>
          <DialogHeader>
            <DialogTitle data-testid={TEST_IDS.confirmDialog.title}>{options?.title}</DialogTitle>
            {options?.description != null && (
              <DialogDescription className="whitespace-pre-line">
                {options.description}
              </DialogDescription>
            )}
          </DialogHeader>
          <DialogFooter>
            <Button
              type="button"
              variant="secondary"
              data-testid={TEST_IDS.confirmDialog.cancel}
              onClick={() => settle(false)}
            >
              {options?.cancelLabel ?? t('shared.action.cancel')}
            </Button>
            <Button
              type="button"
              variant={options?.destructive ? 'destructive' : 'default'}
              data-testid={TEST_IDS.confirmDialog.confirm}
              onClick={() => settle(true)}
            >
              {options?.confirmLabel ?? t('shared.action.confirm')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ConfirmContext.Provider>
  )
}

export function useConfirm() {
  const context = useContext(ConfirmContext)
  if (!context) throw new Error('useConfirm must be used within ConfirmProvider')
  return context.confirm
}
