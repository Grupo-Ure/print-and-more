import { useState, type FormEvent } from 'react'
import { Trash2 } from 'lucide-react'
import { useToast } from '../Toast'
import { useConfirm } from '../ConfirmDialog'
import {
  useCreateUser,
  useCurrentUser,
  useDeleteUser,
  useUpdateUserDeveloperFlag,
  useUpdateUserRole,
  useUsers,
} from '../../queries/userQueries'
import type { UserRow } from '../../services/userService'
import { roleLabel } from '../../lib/roleLabels'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { TEST_IDS } from '@e2e/support/testIds'
import { useWording } from '../../i18n/useWording'
import { formatDateNumeric } from '../../lib/formatDate'
import { failureMessage } from '../../lib/failureMessage'

const IDS = TEST_IDS.settings.userManagement

type ManagedRole = 'EMPLOYEE' | 'ADMIN'

const CREATE_FORM_INITIAL = { email: '', password: '', name: '', role: 'EMPLOYEE' as ManagedRole }

/** Card header of the accounts table, with an optional right-aligned action. */
function CardHeader({
  title,
  note,
  action,
}: {
  title: string
  note: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-4 py-3">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="text-xs text-neutral-500 desktop:text-sm">{note}</p>
      </div>
      {action}
    </div>
  )
}

/** Create-account dialog; the page is super-admin gated, so the role is freely selectable. */
function CreateAccountDialog({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md" data-testid={IDS.createDialog.root}>
        {/* The content unmounts on close, so the form starts fresh each time. */}
        <CreateAccountForm onOpenChange={onOpenChange} />
      </DialogContent>
    </Dialog>
  )
}

function CreateAccountForm({ onOpenChange }: { onOpenChange: (open: boolean) => void }) {
  const { t } = useWording()
  const { showError, showSuccess } = useToast()
  const createUser = useCreateUser()
  const [form, setForm] = useState(CREATE_FORM_INITIAL)

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    createUser.mutate(form, {
      onSuccess: user => {
        showSuccess(t('settings.users.new.created', { name: user.name }))
        onOpenChange(false)
      },
      onError: err => showError(failureMessage(err, t('settings.users.new.failed'))),
    })
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t('settings.users.new.title')}</DialogTitle>
        <DialogDescription>{t('settings.users.new.text')}</DialogDescription>
      </DialogHeader>

      <form className="flex flex-col gap-3" onSubmit={handleSubmit}>
        <div className="flex flex-col gap-1">
          <Label htmlFor="new-user-name">{t('shared.field.name')}</Label>
          <Input
            id="new-user-name"
            data-testid={IDS.createDialog.name}
            autoFocus
            required
            value={form.name}
            onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="new-user-email">{t('shared.field.email')}</Label>
          <Input
            id="new-user-email"
            data-testid={IDS.createDialog.email}
            type="email"
            required
            value={form.email}
            onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label htmlFor="new-user-password">{t('settings.users.new.password')}</Label>
          <Input
            id="new-user-password"
            data-testid={IDS.createDialog.password}
            type="password"
            required
            minLength={6}
            value={form.password}
            onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label>{t('settings.users.role')}</Label>
          <Select
            value={form.role}
            onValueChange={next => {
              if (next === 'EMPLOYEE' || next === 'ADMIN') setForm(f => ({ ...f, role: next }))
            }}
          >
            <SelectTrigger className="w-full" data-testid={IDS.createDialog.role} data-value={form.role}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="EMPLOYEE">{roleLabel(t, 'EMPLOYEE')}</SelectItem>
              <SelectItem value="ADMIN">{roleLabel(t, 'ADMIN')}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <DialogFooter className="mt-1">
          <Button
            type="button"
            variant="outline"
            data-testid={IDS.createDialog.cancel}
            onClick={() => onOpenChange(false)}
          >
            {t('shared.action.cancel')}
          </Button>
          <Button type="submit" data-testid={IDS.createDialog.submit} disabled={createUser.isPending}>
            {t(createUser.isPending ? 'settings.users.new.creating' : 'settings.users.new.title')}
          </Button>
        </DialogFooter>
      </form>
    </>
  )
}

/**
 * Settings → User management (super admins): the accounts table with role
 * changes, the developer flag, deletion and account creation. The Settings
 * page only offers this section to super admins; the DB and the Edge
 * Function enforce the rules.
 */
export function UserManagementSettings() {
  const { t, language } = useWording()
  const { showError, showSuccess } = useToast()
  const confirm = useConfirm()

  const { data: currentUser, isLoading: currentUserLoading } = useCurrentUser()
  const { data: users, isLoading: usersLoading } = useUsers()
  const updateRole = useUpdateUserRole()
  const updateDeveloperFlag = useUpdateUserDeveloperFlag()
  const deleteUser = useDeleteUser()

  const [createOpen, setCreateOpen] = useState(false)

  if (currentUserLoading) return null

  const isSuperAdmin = currentUser?.role === 'SUPER_ADMIN'

  // UX gating only — the DB triggers and the Edge Function enforce the matrix.
  const canChangeRole = (target: UserRow) =>
    isSuperAdmin && target.role !== 'SUPER_ADMIN' && target.id !== currentUser?.id
  // A super admin row is only ever touched by the account itself — which is
  // exactly the developer flagging their own account.
  const canChangeDeveloperFlag = (target: UserRow) =>
    isSuperAdmin && (target.role !== 'SUPER_ADMIN' || target.id === currentUser?.id)
  const canDelete = (target: UserRow) =>
    target.role !== 'SUPER_ADMIN' &&
    target.id !== currentUser?.id &&
    (isSuperAdmin || target.role === 'EMPLOYEE')

  const handleRoleChange = (target: UserRow, role: ManagedRole) => {
    updateRole.mutate(
      { id: target.id, role },
      {
        onSuccess: () => showSuccess(t('settings.users.roleChanged', { name: target.name, role: roleLabel(t, role) })),
        onError: err => showError(failureMessage(err, t('settings.users.roleNotChanged'))),
      },
    )
  }

  const handleDeveloperFlagChange = (target: UserRow, isDeveloper: boolean) => {
    updateDeveloperFlag.mutate(
      { id: target.id, isDeveloper },
      {
        onSuccess: () =>
          showSuccess(
            t(isDeveloper ? 'settings.users.hidden' : 'settings.users.shown', { name: target.name }),
          ),
        onError: err => showError(failureMessage(err, t('settings.users.developerNotChanged'))),
      },
    )
  }

  const handleDelete = async (user: UserRow) => {
    const confirmed = await confirm({
      title: t('settings.users.deleteTitle'),
      description: t('settings.users.deleteText', { name: user.name, email: user.email }),
      confirmLabel: t('shared.action.delete'),
      destructive: true,
    })
    if (!confirmed) return
    deleteUser.mutate(user.id, {
      onSuccess: () => showSuccess(t('settings.users.deleted', { name: user.name })),
      onError: err => showError(failureMessage(err, t('settings.users.notDeleted'))),
    })
  }

  return (
    <div data-testid={IDS.root} className="flex w-full flex-col gap-3">
      <h1>{t('settings.users.title')}</h1>

      <section className="rounded-md border border-neutral-200">
        <CardHeader
          title={t('settings.users.accounts')}
          note={t('settings.users.accountsText')}
          action={
            <Button type="button" data-testid={IDS.create} onClick={() => setCreateOpen(true)}>
              {t('settings.users.new.open')}
            </Button>
          }
        />
        <Table data-testid={IDS.table}>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">{t('shared.field.name')}</TableHead>
              <TableHead>{t('shared.field.email')}</TableHead>
              <TableHead>{t('settings.users.role')}</TableHead>
              <TableHead title={t('settings.users.developerHint')}>{t('settings.users.developer')}</TableHead>
              <TableHead>{t('settings.users.created')}</TableHead>
              <TableHead className="pr-4 text-right">{t('settings.users.actions')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usersLoading && (
              <TableRow>
                <TableCell colSpan={6} className="pl-4 text-neutral-500">
                  {t('shared.loading')}
                </TableCell>
              </TableRow>
            )}
            {(users ?? []).map(user => (
              <TableRow key={user.id} data-testid={IDS.row} data-user-id={user.id} data-role={user.role}>
                <TableCell className="pl-4">
                  {user.name}
                  {user.id === currentUser?.id && (
                    <span className="ml-1 text-neutral-400">{t('settings.users.you')}</span>
                  )}
                </TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>
                  {canChangeRole(user) ? (
                    <Select
                      value={user.role}
                      disabled={updateRole.isPending}
                      onValueChange={next => {
                        if (next === 'EMPLOYEE' || next === 'ADMIN') handleRoleChange(user, next)
                      }}
                    >
                      <SelectTrigger size="sm" className="w-32" data-testid={IDS.rowRole} data-value={user.role}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="EMPLOYEE">{roleLabel(t, 'EMPLOYEE')}</SelectItem>
                        <SelectItem value="ADMIN">{roleLabel(t, 'ADMIN')}</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Badge
                      data-testid={IDS.rowRoleBadge}
                      data-value={user.role}
                      variant={user.role === 'EMPLOYEE' ? 'secondary' : 'default'}
                    >
                      {roleLabel(t, user.role)}
                    </Badge>
                  )}
                </TableCell>
                <TableCell>
                  <Switch
                    data-testid={IDS.rowDeveloper}
                    aria-label={t('settings.users.developerSwitch')}
                    checked={user.is_developer}
                    disabled={!canChangeDeveloperFlag(user) || updateDeveloperFlag.isPending}
                    onCheckedChange={checked => handleDeveloperFlagChange(user, checked === true)}
                  />
                </TableCell>
                <TableCell>{formatDateNumeric(user.created_at, language)}</TableCell>
                <TableCell className="pr-4 text-right">
                  {canDelete(user) && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      title={t('shared.action.delete')}
                      aria-label={t('shared.action.delete')}
                      data-testid={IDS.rowDelete}
                      disabled={deleteUser.isPending}
                      onClick={() => void handleDelete(user)}
                      className="hover:bg-destructive/10 hover:text-destructive"
                    >
                      <Trash2 />
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <CreateAccountDialog open={createOpen} onOpenChange={setCreateOpen} />
    </div>
  )
}
