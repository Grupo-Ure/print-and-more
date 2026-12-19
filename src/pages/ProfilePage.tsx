import { useRef, useState } from 'react'
import { Camera, Check, Loader2, Pencil, X } from 'lucide-react'
import { Login } from '../components/Login'
import { ChangePasswordDialog } from '../components/ChangePasswordDialog'
import { UserAvatar } from '../components/UserAvatar'
import { LanguageSelect } from '../components/fields/LanguageSelect'
import { useToast } from '../components/Toast'
import { useSupabaseSession } from '../hooks/useSupabaseSession'
import {
  useCurrentUser,
  useRemoveOwnAvatar,
  useUpdateOwnAvatar,
  useUpdateOwnLanguage,
  useUpdateOwnName,
} from '../queries/userQueries'
import { useWording } from '../i18n/useWording'
import { formatDateNumeric } from '../lib/formatDate'
import { roleLabel } from '../lib/roleLabels'
import type { UserRow } from '../services/userService'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { TEST_IDS } from '@e2e/support/testIds'
import { failureMessage } from '../lib/failureMessage'

/** Label/value row of the account details card. */
function ProfileRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[11rem_minmax(0,1fr)] items-center gap-4 px-4 py-2.5">
      <span className="text-neutral-500">{label}</span>
      <span className="min-w-0 truncate text-foreground">{value}</span>
    </div>
  )
}

/** Name row that flips into an inline input with save/cancel. */
function EditableNameRow({ user }: { user: UserRow }) {
  const { t } = useWording()
  const { showError } = useToast()
  const updateName = useUpdateOwnName()
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(user.name)

  const save = () => {
    const name = draft.trim()
    if (!name) return
    if (name === user.name) {
      setEditing(false)
      return
    }
    updateName.mutate(name, {
      onSuccess: () => setEditing(false),
      onError: error => showError(failureMessage(error, t('account.profile.nameNotSaved'))),
    })
  }

  return (
    <div className="grid grid-cols-[11rem_minmax(0,1fr)] items-center gap-4 px-4 py-2.5">
      <span className="text-neutral-500">{t('shared.field.name')}</span>
      {editing ? (
        <span className="flex min-w-0 items-center gap-1">
          <Input
            autoFocus
            value={draft}
            onChange={event => setDraft(event.target.value)}
            onKeyDown={event => {
              if (event.key === 'Enter') save()
              if (event.key === 'Escape') setEditing(false)
            }}
            disabled={updateName.isPending}
            className="h-9 max-w-64"
          />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('account.profile.saveName')}
            onClick={save}
            disabled={updateName.isPending || !draft.trim()}
          >
            {updateName.isPending ? <Loader2 className="animate-spin" /> : <Check />}
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('shared.action.cancel')}
            onClick={() => setEditing(false)}
            disabled={updateName.isPending}
          >
            <X />
          </Button>
        </span>
      ) : (
        <span className="flex min-w-0 items-center gap-1">
          <span className="truncate text-foreground">{user.name}</span>
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={t('account.profile.editName')}
            onClick={() => {
              setDraft(user.name)
              setEditing(true)
            }}
          >
            <Pencil />
          </Button>
        </span>
      )}
    </div>
  )
}

/** The language the app shows itself in; picking another switches the whole app once it is saved. */
function LanguageRow({ user }: { user: UserRow }) {
  const { showError } = useToast()
  const { t } = useWording()
  const updateLanguage = useUpdateOwnLanguage()

  return (
    <div className="grid grid-cols-[11rem_minmax(0,1fr)] items-center gap-4 px-4 py-2.5">
      <span className="text-neutral-500">{t('account.profile.language')}</span>
      <LanguageSelect
        value={user.language}
        disabled={updateLanguage.isPending}
        onChange={language =>
          updateLanguage.mutate(language, {
            onError: error => showError(failureMessage(error, t('account.profile.languageNotSaved'))),
          })
        }
        testId={TEST_IDS.profilePage.language}
        optionTestId={TEST_IDS.profilePage.languageOption}
      />
    </div>
  )
}

/**
 * Identity card: large avatar with a hover overlay to pick a new image,
 * name, email, role badge, and the change/remove picture actions.
 */
function IdentityCard({ user }: { user: UserRow }) {
  const { t } = useWording()
  const { showError } = useToast()
  const updateAvatar = useUpdateOwnAvatar()
  const removeAvatar = useRemoveOwnAvatar()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const busy = updateAvatar.isPending || removeAvatar.isPending

  const onFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    // Reset so picking the same file again still fires a change event.
    event.target.value = ''
    if (!file) return
    updateAvatar.mutate(file, {
      onError: error => showError(failureMessage(error, t('account.profile.pictureNotSaved'))),
    })
  }

  return (
    <section className="flex flex-col items-center rounded-md border border-neutral-200 p-6 text-center">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={onFileChange}
      />
      <button
        type="button"
        aria-label={t('account.profile.pictureButton')}
        disabled={busy}
        onClick={() => fileInputRef.current?.click()}
        className="group relative shrink-0 cursor-pointer rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <UserAvatar name={user.name} avatarUrl={user.avatar_url} className="size-24 text-4xl" />
        <span
          className={`absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white transition-opacity ${
            busy ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
          }`}
        >
          {busy ? <Loader2 className="size-6 animate-spin" /> : <Camera className="size-6" />}
        </span>
      </button>
      <div className="mt-3 w-full truncate text-lg font-semibold text-foreground desktop:text-xl">
        {user.name}
      </div>
      <div className="w-full truncate text-sm text-neutral-500 desktop:text-base">{user.email}</div>
      <Badge variant={user.role === 'EMPLOYEE' ? 'secondary' : 'default'} className="mt-3">
        {roleLabel(t, user.role)}
      </Badge>
      <div className="mt-4 flex gap-3 text-sm">
        <button
          type="button"
          disabled={busy}
          onClick={() => fileInputRef.current?.click()}
          className="cursor-pointer text-primary hover:underline disabled:pointer-events-none disabled:opacity-50"
        >
          {updateAvatar.isPending ? t('account.profile.uploadingPicture') : t('account.profile.changePicture')}
        </button>
        {user.avatar_url && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              removeAvatar.mutate(undefined, {
                onError: error => showError(failureMessage(error, t('account.profile.pictureNotRemoved'))),
              })
            }
            className="cursor-pointer text-neutral-500 hover:underline disabled:pointer-events-none disabled:opacity-50"
          >
            {t('account.profile.removePicture')}
          </button>
        )}
      </div>
    </section>
  )
}

/**
 * The signed-in user's account page. Name, language and profile picture are editable
 * (self-service); email and role are read-only — they are managed by admins.
 * Full-width like the stock pages: identity card beside the account details.
 */
export function ProfilePage() {
  const { t, language } = useWording()
  const { session, loading: sessionLoading } = useSupabaseSession()
  const { data: user, isLoading: userLoading } = useCurrentUser()
  const [passwordDialogOpen, setPasswordDialogOpen] = useState(false)

  if (sessionLoading) return null
  if (!session) return <Login />
  if (userLoading || !user) return null

  return (
    <main className="flex w-full flex-col gap-3 p-3">
      <h1>{t('account.profile.title')}</h1>

      <div className="grid grid-cols-[20rem_minmax(0,1fr)] items-start gap-3 desktop:grid-cols-[24rem_minmax(0,1fr)]">
        <IdentityCard user={user} />

        <section className="rounded-md border border-neutral-200">
          <div className="border-b border-neutral-200 px-4 py-3">
            <h2 className="font-semibold">{t('account.profile.details')}</h2>
            <p className="text-xs text-neutral-500 desktop:text-sm">
              {t('account.profile.managedByAdmin')}
            </p>
          </div>

          {/* Same scale as the order page's body text (global `p` element scale). */}
          <div className="divide-y divide-neutral-100 py-1 text-base desktop:text-lg">
            <EditableNameRow user={user} />
            <LanguageRow user={user} />
            <ProfileRow label={t('shared.field.email')} value={user.email} />
            <ProfileRow label={t('account.profile.role')} value={roleLabel(t, user.role)} />
            <ProfileRow
              label={t('account.profile.memberSince')}
              value={formatDateNumeric(user.created_at, language)}
            />
          </div>

          <div className="border-t border-neutral-200 px-4 py-3">
            <Button type="button" variant="outline" onClick={() => setPasswordDialogOpen(true)}>
              {t('account.password.change')}
            </Button>
          </div>
        </section>
      </div>

      <ChangePasswordDialog open={passwordDialogOpen} onOpenChange={setPasswordDialogOpen} />
    </main>
  )
}
