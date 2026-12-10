import { useEffect, useState, type CSSProperties } from 'react'
import type { Session } from '@supabase/supabase-js'
import { authService } from '../services/authService'
import { Login } from '../components/Login'
import { OrderSidebar } from '../components/OrderSidebar'
import { OrderDetails } from '../components/OrderDetails'
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar'
import { useIsMobile } from '@/hooks/use-mobile'
import { OrderWorkspaceProvider } from '../context/order.context'
import { useOrdersViewLiveRefresh } from '../queries/orderQueries'

export function OrderWorkspace() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    authService
      .getSession()
      .then(session => {
        setSession(session)
        setLoading(false)
      })
      .catch(() => setLoading(false))
    // Also resolves loading: getSession() can stall on supabase's auth lock
    // (orphaned by StrictMode double-mounts), while the listener always fires
    // INITIAL_SESSION on subscribe.
    const { subscription } = authService.onAuthStateChange((_event, session) => {
      setSession(session)
      setLoading(false)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (loading) return null
  if (!session) return <Login />

  return (
    <OrderWorkspaceProvider>
      <WorkspaceShell />
    </OrderWorkspaceProvider>
  )
}

function WorkspaceShell() {
  // Sidebar width per breakpoint — never content-driven. Below the `desktop:`
  // breakpoint it follows the window, from the small-laptop width upwards.
  const isCompact = useIsMobile()
  // Other users' changes, and the database's own, reach the open order live.
  useOrdersViewLiveRefresh()

  return (
    <SidebarProvider
      defaultOpen
      style={{ '--sidebar-width': isCompact ? 'clamp(15rem, 21vw, 19rem)' : '26rem' } as CSSProperties}
      className="h-full min-h-0 font-sans text-sm"
    >
      <OrderSidebar />

      <SidebarInset className="flex flex-col h-full overflow-hidden">
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <OrderDetails />
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
