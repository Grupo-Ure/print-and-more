import { useEffect } from 'react'
import { OrderWorkspace } from './pages/OrderWorkspace'
import { ProductionPage } from './pages/ProductionPage'
import { StampStockPage } from './pages/StampStockPage'
import { TextileStockPage } from './pages/TextileStockPage'
import { HistoryPage } from './pages/HistoryPage'
import { AuditExportPage } from './pages/AuditExportPage'
import { SettingsPage } from './pages/SettingsPage'
import { ProfilePage } from './pages/ProfilePage'
import { ReleaseNotesPage } from './pages/ReleaseNotesPage'
import { ToastContainer, ToastProvider } from './components/Toast'
import { ConfirmProvider } from './components/ConfirmDialog'
import { ForcedPasswordChange } from './components/ChangePasswordDialog'
import { AppNavbar } from './components/AppNavbar'
import { useNavigation, type AppView } from './context/navigation.context'
import { useBackupDelivery } from './hooks/useBackupDelivery'
import { useUserLanguage } from './hooks/useUserLanguage'
import { useWordingOverrides } from './hooks/useWordingOverrides'
import { authService } from './services/authService'

function ActiveView({ view }: { view: AppView }) {
  switch (view) {
    case 'orders':
      return <OrderWorkspace />
    case 'production':
      return <ProductionPage />
    case 'stampStock':
      return <StampStockPage />
    case 'textileStock':
      return <TextileStockPage />
    case 'history':
      return <HistoryPage />
    case 'auditExport':
      return <AuditExportPage />
    case 'settings':
      return <SettingsPage />
    case 'profile':
      return <ProfilePage />
    case 'releaseNotes':
      return <ReleaseNotesPage />
  }
}

function App() {
  const { view } = useNavigation()

  useUserLanguage()
  useWordingOverrides()

  useEffect(() => {
    void authService.discardRevokedSession()
  }, [])

  // Brings waiting backups to the shop folder while the app runs; desktop only.
  useBackupDelivery()

  return (
    <ToastProvider>
      <ConfirmProvider>
        <ToastContainer />
        <ForcedPasswordChange />
        <div className="flex h-screen flex-col overflow-hidden">
          <AppNavbar />
          <div className="min-h-0 flex-1 overflow-auto">
            <ActiveView view={view} />
          </div>
        </div>
      </ConfirmProvider>
    </ToastProvider>
  )
}

export default App
