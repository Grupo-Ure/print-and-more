import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  recordRetentionService,
  type RecordRetentionSettings,
  type RecordRetentionSettingsPatch,
} from '../services/recordRetentionService'

export const recordRetentionKeys = {
  settings: ['record-retention', 'settings'] as const,
}

export function useRecordRetention() {
  return useQuery({
    queryKey: recordRetentionKeys.settings,
    queryFn: () => recordRetentionService.get(),
    staleTime: 60_000,
  })
}

/**
 * Saves the changed period. Not optimistic: the field shows the stored value
 * once the database has taken it, as the other settings do.
 */
export function useUpdateRecordRetention() {
  const queryClient = useQueryClient()
  return useMutation<RecordRetentionSettings, Error, RecordRetentionSettingsPatch>({
    mutationFn: patch => recordRetentionService.update(patch),
    onSuccess: saved => {
      queryClient.setQueryData<RecordRetentionSettings>(recordRetentionKeys.settings, saved)
    },
  })
}
