// Exposes window.__SENTRY_IPC__ so the renderer SDK forwards events to the
// main process over IPC (sandbox-safe; falls back to sentry-ipc:// without it).
import '@sentry/electron/preload'
import { contextBridge, ipcRenderer, webUtils, type IpcRendererEvent } from 'electron'
import type {
  BackupDeliverRequest,
  BackupDeliverResult,
  BackupIdentity,
  BackupPickResult,
  BackupProbeResult,
  BackupRemoveRequest,
  BackupRemoveResult,
  BackupShare,
} from './backups'
import type { AuthCallback } from './deepLinks'
import type { Failure } from './failures'

/** Subscribes to a main→renderer channel and returns its unsubscribe. */
function subscribe<T>(channel: string, listener: (payload: T) => void): () => void {
  const handler = (_event: IpcRendererEvent, payload: T): void => listener(payload)
  ipcRenderer.on(channel, handler)
  return () => {
    ipcRenderer.off(channel, handler)
  }
}

// The renderer-facing native API surface — the only thing that may cross the
// sandbox boundary. Mirrored for the renderer in src/types/electron-api.d.ts.
contextBridge.exposeInMainWorld('pam', {
  revealPath: (path: string): Promise<{ ok: true } | ({ ok: false } & Failure)> =>
    ipcRenderer.invoke('shell:reveal-path', path),
  // The dialog's title is worded by the renderer, in the user's language.
  pickFiles: (title: string): Promise<string[]> => ipcRenderer.invoke('dialog:pick-files', title),
  // Real disk path of a dropped/selected File object (the web platform hides it).
  getPathForFile: (file: File): string => webUtils.getPathForFile(file),
  // Bytes of a linked file, for the approval proof upload; validated in main.
  readFile: (path: string): Promise<{ ok: true; data: Uint8Array } | ({ ok: false } & Failure)> =>
    ipcRenderer.invoke('fs:read-file', path),
  // Opens the OAuth sign-in page in the system browser; https only, enforced in main.
  openExternal: (url: string): Promise<{ ok: true } | { ok: false; code: 'INVALID_URL' | 'NOT_HTTPS' }> =>
    ipcRenderer.invoke('shell:open-external', url),
  deepLinks: {
    /** Returns the order id a pam://order/<id> link parked, and clears it. */
    consumePending: (): Promise<string | null> => ipcRenderer.invoke('deeplink:consume-pending'),
    /** Fires when an order link arrives; the id is read via consumePending(). */
    onOrderLink: (listener: () => void): (() => void) =>
      subscribe<void>('deeplink:order', listener),
    /** Fires when the OAuth callback returns from the system browser. */
    onAuthCallback: (listener: (result: AuthCallback) => void): (() => void) =>
      subscribe<AuthCallback>('deeplink:auth', listener),
  },
  // Delivery of backups into the shop folder and their deletion from it; the file never passes through the renderer.
  backups: {
    identity: (): Promise<BackupIdentity> => ipcRenderer.invoke('backups:identity'),
    pickFolder: (title: string): Promise<BackupPickResult> => ipcRenderer.invoke('backups:pick-folder', title),
    probeFolder: (share: BackupShare, requiredBytes?: number): Promise<BackupProbeResult> =>
      ipcRenderer.invoke('backups:probe-folder', share, requiredBytes),
    deliver: (request: BackupDeliverRequest): Promise<BackupDeliverResult> =>
      ipcRenderer.invoke('backups:deliver', request),
    remove: (request: BackupRemoveRequest): Promise<BackupRemoveResult> =>
      ipcRenderer.invoke('backups:remove', request),
  },
})
