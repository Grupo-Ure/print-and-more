import { useQueryClient } from '@tanstack/react-query'
import { ChevronDown, FileArchive, LogOut, Settings, Sparkles } from 'lucide-react'
import { authService } from '../services/authService'
import { useCurrentUser, useIsAdmin } from '../queries/userQueries'
import { fillSlots } from '../i18n/slots'
import { useWording } from '../i18n/useWording'
import { formatDateNumeric } from '../lib/formatDate'
import { roleLabel } from '../lib/roleLabels'
import { useNavigation } from '../context/navigation.context'
import { UserAvatar } from './UserAvatar'
import { Badge } from '@/components/ui/badge'
import { TEST_IDS } from '@e2e/support/testIds'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

function firstNameOf(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name
}

/**
 * Navbar user section: avatar + greeting as a trigger for the account menu
 * (identity card, profile settings, release notes, the business audit export
 * for admins, sign out).
 */
export function NavbarUserMenu() {
  const { navigate } = useNavigation()
  const { t, language } = useWording()
  const queryClient = useQueryClient()
  const { data: user } = useCurrentUser()
  const { isAdmin } = useIsAdmin()

  if (!user) return null

  const signOut = async () => {
    await authService.signOut()
    // Drop every cached query so nothing from this account survives into the
    // next session (the auth listener swaps the app to the login screen).
    queryClient.clear()
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        data-testid={TEST_IDS.navbar.userMenu.trigger}
        data-user-email={user.email}
        className="group flex cursor-pointer items-center gap-2 rounded-lg px-2 py-0.5 text-sm text-neutral-600 transition-colors outline-none select-none hover:text-neutral-900 focus-visible:ring-3 focus-visible:ring-ring/50 aria-expanded:text-neutral-900"
      >
        <UserAvatar name={user.name} avatarUrl={user.avatar_url} />
        <span>
          {fillSlots(slots => t('account.menu.greeting', slots), {
            name: (
              <span key="name" className="font-medium">
                {firstNameOf(user.name)}
              </span>
            ),
          })}
        </span>
        <ChevronDown className="size-3 text-neutral-400 transition-transform group-aria-expanded:rotate-180" />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className="w-96" data-testid={TEST_IDS.navbar.userMenu.content}>
        <div className="flex items-center gap-3 px-2 pt-2 pb-1.5">
          <UserAvatar name={user.name} avatarUrl={user.avatar_url} className="size-10 text-lg" />
          <div className="min-w-0">
            <div data-testid={TEST_IDS.navbar.userMenu.name} className="truncate text-xl font-medium text-foreground">
              {user.name}
            </div>
            <div data-testid={TEST_IDS.navbar.userMenu.email} className="truncate text-base text-muted-foreground">
              {user.email}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 px-2 pb-2">
          <Badge
            data-testid={TEST_IDS.navbar.userMenu.role}
            data-role={user.role}
            variant={user.role === 'EMPLOYEE' ? 'secondary' : 'default'}
          >
            {roleLabel(t, user.role)}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {t('account.menu.since', { date: formatDateNumeric(user.created_at, language) })}
          </span>
        </div>

        <DropdownMenuSeparator />
        <DropdownMenuItem data-testid={TEST_IDS.navbar.userMenu.profile} onSelect={() => navigate('profile')}>
          <Settings className="text-neutral-400" />
          {t('account.menu.profileSettings')}
        </DropdownMenuItem>
        <DropdownMenuItem
          data-testid={TEST_IDS.navbar.userMenu.releaseNotes}
          onSelect={() => navigate('releaseNotes')}
        >
          <Sparkles className="text-neutral-400" />
          {t('shared.releaseNotes.title')}
        </DropdownMenuItem>
        {isAdmin && (
          <DropdownMenuItem data-testid={TEST_IDS.navbar.userMenu.auditExport} onSelect={() => navigate('auditExport')}>
            <FileArchive className="text-neutral-400" />
            {t('glossary.term.businessAuditExport')}
          </DropdownMenuItem>
        )}

        <DropdownMenuSeparator />
        <DropdownMenuItem
          data-testid={TEST_IDS.navbar.userMenu.signOut}
          variant="destructive"
          onSelect={() => void signOut()}
        >
          <LogOut />
          {t('account.menu.signOut')}
        </DropdownMenuItem>

        <DropdownMenuSeparator />
        <div className="px-2 py-1 text-center text-sm text-muted-foreground select-none">
          {`Print And More v${__APP_VERSION__}`}
        </div>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
