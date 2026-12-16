import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { TFunction } from 'i18next'
import type { LucideIcon } from 'lucide-react'
import { ClipboardList, Factory, History, Settings, Shirt, Stamp } from 'lucide-react'
import { authService } from '../services/authService'
import { useIsAdmin } from '../queries/userQueries'
import { useWording } from '../i18n/useWording'
import { NavbarUserMenu } from './NavbarUserMenu'
import { useNavigation, type AppView } from '../context/navigation.context'
import { cn } from '@/lib/utils'
import { TEST_IDS } from '@e2e/support/testIds'
import logo from '../assets/pam-logo-full.png'

type NavItem = {
  view: AppView
  label: (t: TFunction) => string
  icon: LucideIcon
}

/** Every role: the desk's orders view and the production feed. */
const EVERYONE_ITEMS: NavItem[] = [
  { view: 'orders', label: t => t('glossary.term.orders'), icon: ClipboardList },
  { view: 'production', label: t => t('glossary.term.production'), icon: Factory },
]

/** Admins (super admins included): stock, the whole history and the settings page. */
const ADMIN_ITEMS: NavItem[] = [
  { view: 'stampStock', label: t => t('shared.navigation.stampStock'), icon: Stamp },
  { view: 'textileStock', label: t => t('shared.navigation.textileStock'), icon: Shirt },
  { view: 'history', label: t => t('glossary.term.history'), icon: History },
  { view: 'settings', label: t => t('glossary.term.settings'), icon: Settings },
]

function NavbarLink({ item }: { item: NavItem }) {
  const { view, navigate } = useNavigation()
  const { t } = useWording()
  const isActive = view === item.view
  const Icon = item.icon
  return (
    <button
      type="button"
      data-testid={TEST_IDS.navbar.link}
      data-view={item.view}
      aria-current={isActive ? 'page' : undefined}
      onClick={() => navigate(item.view)}
      className={cn(
        'group flex cursor-pointer items-center gap-1.5 border-b-2 px-2.5 py-1 text-sm transition-colors',
        isActive
          ? 'border-primary font-medium text-neutral-900'
          : 'border-transparent text-neutral-600 hover:text-neutral-900',
      )}
    >
      <Icon
        className={cn(
          'size-4 transition-colors',
          isActive ? 'text-primary' : 'text-neutral-400 group-hover:text-primary',
        )}
      />
      {item.label(t)}
    </button>
  )
}

function RoleGatedLinks() {
  const { isAdmin } = useIsAdmin()
  if (!isAdmin) return null
  return ADMIN_ITEMS.map(item => <NavbarLink key={item.view} item={item} />)
}

export function AppNavbar() {
  const { navigate } = useNavigation()
  const [session, setSession] = useState<Session | null>(null)

  useEffect(() => {
    authService
      .getSession()
      .then(setSession)
      .catch(() => setSession(null))
    const { subscription } = authService.onAuthStateChange((_event, newSession) => {
      setSession(newSession)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (!session) return null

  return (
    <nav
      data-testid={TEST_IDS.navbar.root}
      className="grid shrink-0 grid-cols-[1fr_auto_1fr] items-center border-b border-neutral-200 bg-neutral-50 px-3 py-1.5 font-sans"
    >
      <div className="flex items-center justify-start">
        <button type="button" onClick={() => navigate('orders')} className="cursor-pointer">
          <img src={logo} alt="Print And More" draggable={false} className="h-8 w-auto select-none" />
        </button>
      </div>
      <div className="flex items-center justify-center gap-1">
        {EVERYONE_ITEMS.map(item => (
          <NavbarLink key={item.view} item={item} />
        ))}
        <RoleGatedLinks />
      </div>
      <div className="flex justify-end">
        <NavbarUserMenu />
      </div>
    </nav>
  )
}
