import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  recordRetentionService,
  type RecordRetentionSettings,
  type RecordRetentionSettingsPatch,
} from '../services/recordRetentionService'

export const recordRetentionKeys = {
  settings: ['record-retention', 'settings'] as const,
  erasingRuns: ['record-retention', 'erasing-runs'] as const,
  lastRun: ['record-retention', 'last-run'] as const,
  due: ['record-retention', 'due'] as const,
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
 * once the database has taken it, as the other settings do. What the next
 * run would erase is judged by the period, so it is read again.
 */
export function useUpdateRecordRetention() {
  const queryClient = useQueryClient()
  return useMutation<RecordRetentionSettings, Error, RecordRetentionSettingsPatch>({
    mutationFn: patch => recordRetentionService.update(patch),
    onSuccess: saved => {
      queryClient.setQueryData<RecordRetentionSettings>(recordRetentionKeys.settings, saved)
      void queryClient.invalidateQueries({ queryKey: recordRetentionKeys.due })
    },
  })
}

/** The erasure's runs that erased something, newest first. */
export function useErasingRuns() {
  return useQuery({
    queryKey: recordRetentionKeys.erasingRuns,
    queryFn: () => recordRetentionService.listErasingRuns(),
    staleTime: 60_000,
  })
}

/** The erasure's newest run, whatever it erased; null before it has ever run. */
export function useLastErasureRun() {
  return useQuery({
    queryKey: recordRetentionKeys.lastRun,
    queryFn: () => recordRetentionService.getLastRun(),
    staleTime: 60_000,
  })
}

/** How many records of each kind the next run would erase. */
export function useRecordsDue() {
  return useQuery({
    queryKey: recordRetentionKeys.due,
    queryFn: () => recordRetentionService.countRecordsDue(),
    staleTime: 60_000,
  })
}
