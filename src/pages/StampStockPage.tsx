import { StockPageShell } from '../components/stock/StockPageShell'
import { StampStockProvider } from '../components/stampStock/StampStockProvider'
import { StampStockView } from '../components/stampStock/StampStockView'
import { useWording } from '../i18n/useWording'

export function StampStockPage() {
  const { t } = useWording()
  return (
    <StockPageShell accessDeniedDescription={t('stampStock.adminOnly')}>
      <StampStockProvider>
        <StampStockView />
      </StampStockProvider>
    </StockPageShell>
  )
}
