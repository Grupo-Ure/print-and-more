import { useEffect } from 'react'
import { applyOverrides } from '../i18n/overrides'
import { useTranslationOverrides } from '../queries/translationOverrideQueries'
import { useCurrentUser } from '../queries/userQueries'

/**
 * Shows the German the shop set in Settings → Translations in place of the
 * shipped wording: once someone is signed in, and again whenever the
 * wordings are read anew — each time the window regains focus. Signed out,
 * the wordings last applied stay on — the sign-in screen's own texts are
 * never overridden.
 */
export function useWordingOverrides(): void {
  const { data: user } = useCurrentUser()
  const { data: overrides, refetch } = useTranslationOverrides(Boolean(user))
  const isSignedIn = Boolean(user)

  // A desktop window regains focus without ever having been hidden, which the
  // query library's own focus refetch does not see.
  useEffect(() => {
    if (!isSignedIn) return
    const readAgain = () => void refetch()
    window.addEventListener('focus', readAgain)
    return () => window.removeEventListener('focus', readAgain)
  }, [isSignedIn, refetch])

  useEffect(() => {
    if (overrides) applyOverrides(overrides)
  }, [overrides])
}
