import { useEffect } from 'react'
import { applyLanguage } from '../i18n'
import { useCurrentUser } from '../queries/userQueries'

/**
 * Shows the app in the signed-in user's language: once the account is loaded,
 * and again when they change it. Signed out, the last language stays on.
 */
export function useUserLanguage(): void {
  const { data: user } = useCurrentUser()
  const language = user?.language

  useEffect(() => {
    if (language) applyLanguage(language)
  }, [language])
}
