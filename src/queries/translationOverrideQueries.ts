import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AppLanguage } from '../types/database'
import { translationOverrideService, type TranslationOverride } from '../services/translationOverrideService'

export const translationOverrideKeys = {
  all: ['translation-overrides'] as const,
  descriptions: (language: AppLanguage) => ['translation-descriptions', language] as const,
}

/**
 * The German wordings the shop set. Read again whenever the window regains
 * focus, so a change made on one computer reaches the others without a
 * restart.
 */
export function useTranslationOverrides(enabled = true) {
  return useQuery({
    queryKey: translationOverrideKeys.all,
    queryFn: () => translationOverrideService.list(),
    enabled,
    staleTime: 60_000,
    refetchOnWindowFocus: 'always',
  })
}

/** Sets the German of one text. Not optimistic: the list shows the wording once the database has taken it. */
export function useSaveTranslationOverride() {
  const queryClient = useQueryClient()
  return useMutation<TranslationOverride, Error, { key: string; german: string }>({
    mutationFn: ({ key, german }) => translationOverrideService.save(key, german),
    onSuccess: saved => {
      queryClient.setQueryData<TranslationOverride[]>(translationOverrideKeys.all, old => [
        ...(old ?? []).filter(row => row.key !== saved.key),
        saved,
      ])
    },
  })
}

/** Puts one text back to the wording the app ships with. */
export function useRemoveTranslationOverride() {
  const queryClient = useQueryClient()
  return useMutation<void, Error, string>({
    mutationFn: key => translationOverrideService.remove(key),
    onSuccess: (_removed, key) => {
      queryClient.setQueryData<TranslationOverride[]>(translationOverrideKeys.all, old =>
        (old ?? []).filter(row => row.key !== key),
      )
    },
  })
}

/**
 * Where each text appears, by key, in the reader's language. Its own file per
 * language, loaded when Settings → Translations is first opened: only that
 * section reads it.
 */
export function useTextDescriptions(language: AppLanguage) {
  return useQuery({
    queryKey: translationOverrideKeys.descriptions(language),
    queryFn: async (): Promise<Record<string, string>> => {
      const file = language === 'de' ? await import('../i18n/descriptions/de') : await import('../i18n/descriptions/en')
      return file.descriptions
    },
    staleTime: Infinity,
  })
}
