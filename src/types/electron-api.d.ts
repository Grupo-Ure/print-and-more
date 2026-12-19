/** App version baked in at build time from package.json (vite.config.ts `define`). */
declare const __APP_VERSION__: string

/**
 * Why a call into the desktop shell failed, as the main process states it
 * (electron/failures.ts): the shell words nothing. The sentence of each code
 * is `desktop.failure.<code>` in the text catalog, read through
 * `desktopFailureMessage`.
 */
type NativeFailureCode =
  | 'INVALID_PATH'
  | 'FOLDER_NOT_OPENED'
  | 'PATH_NOT_FOUND'
  | 'NOT_A_FILE'
  | 'FILE_NOT_FOUND'
  | 'FILE_TOO_LARGE'
  | 'FILE_NOT_READ'
  | 'SHOP_FOLDER_NOT_SET'
  | 'SHARE_NOT_MOUNTED'
  | 'PLATFORM_UNSUPPORTED'
  | 'NOT_ON_A_SHARE'
  | 'PICKED_THE_SHARE'
  | 'FOLDER_UNUSABLE'
  | 'PICK_NOT_CHECKED'
  | 'SHOP_FOLDER_NOT_A_FOLDER'
  | 'SHOP_FOLDER_MISSING'
  | 'BACKUPS_FOLDER_NOT_WRITABLE'
  | 'NOT_ENOUGH_ROOM'
  | 'SHARE_TIMEOUT'
  | 'SHOP_FOLDER_NOT_CHECKED'
  | 'INVALID_FILE_NAME'
  | 'INVALID_FINGERPRINT'
  | 'INVALID_DOWNLOAD_LINK'
  | 'INVALID_DELIVERY_REQUEST'
  | 'INVALID_REMOVAL_REQUEST'
  | 'DELIVERY_RUNNING'
  | 'FILE_NAME_TAKEN'
  | 'DOWNLOAD_FAILED'
  | 'DOWNLOAD_TIMEOUT'
  | 'DOWNLOAD_MISMATCH'
  | 'WRITTEN_FILE_MISMATCH'
  | 'FILE_NOT_WRITTEN'
  | 'FILE_NOT_DELETED'

/** A failure as it comes from the shell; `params` fills the placeholders of the code's sentence. */
type NativeFailure = { code: NativeFailureCode; params?: Record<string, string | number> }

type NativeRevealResult = { ok: true } | ({ ok: false } & NativeFailure)

/** Why a URL was not handed to the system browser. Only a defect causes either, so neither has a sentence. */
type NativeOpenExternalResult = { ok: true } | { ok: false; code: 'INVALID_URL' | 'NOT_HTTPS' }

// Structured clone over IPC hands the renderer its own ArrayBuffer, never a shared one.
type NativeReadFileResult = { ok: true; data: Uint8Array<ArrayBuffer> } | ({ ok: false } & NativeFailure)

/** PKCE callback from the system browser: a single-use code, never a session. `error` is what the sign-in service stated, for the error report. */
type NativeAuthCallback = { ok: true; code: string } | { ok: false; error: string }

/** Which copy of the app this is: a session id for the life of the process, and the machine's name. */
type NativeBackupIdentity = { sessionId: string; machine: string }

/** The app's folder on the shop's share, as `backup_settings` names it; empty parts are `null`. */
type NativeBackupShare = { server: string | null; share: string | null; folder: string | null }

/** Whether this machine can reach the shop folder now, or why not; `path` is where backups would go. */
type NativeBackupProbeResult =
  | { reachable: true; path: string; freeBytes: number }
  | ({ reachable: false; path: string | null } & NativeFailure)

/** A folder picked as the shop folder: the three settings it stands for, or why it cannot be one. */
type NativeBackupPickResult =
  | { status: 'cancelled' }
  | { status: 'picked'; server: string; share: string; folder: string }
  | ({ status: 'refused' } & NativeFailure)

type NativeBackupDeliverResult = { ok: true; sha256: string; path: string } | ({ ok: false } & NativeFailure)

type NativeBackupRemoveResult = { ok: true } | ({ ok: false } & NativeFailure)

/** Native bridge exposed by the Electron preload (electron/preload.ts); absent in a plain browser tab. */
interface Window {
  pam?: {
    revealPath: (path: string) => Promise<NativeRevealResult>
    /** Opens the system's file dialog under `title`, which the caller words. */
    pickFiles: (title: string) => Promise<string[]>
    getPathForFile: (file: File) => string
    /** A linked file's bytes (the approval proof upload); refused for anything but a plain file. */
    readFile: (path: string) => Promise<NativeReadFileResult>
    openExternal: (url: string) => Promise<NativeOpenExternalResult>
    deepLinks: {
      consumePending: () => Promise<string | null>
      /** Returns its own unsubscribe. */
      onOrderLink: (listener: () => void) => () => void
      /** Returns its own unsubscribe. */
      onAuthCallback: (listener: (result: NativeAuthCallback) => void) => () => void
    }
    backups: {
      identity: () => Promise<NativeBackupIdentity>
      /** Opens the system's folder dialog under `title`, which the caller words, and names the picked folder as server, share and folder; refused for a folder not on a network share. */
      pickFolder: (title: string) => Promise<NativeBackupPickResult>
      /** Resolves the folder for this platform and checks it exists, is writable and has `requiredBytes` free; gives up after a few seconds. */
      probeFolder: (share: NativeBackupShare, requiredBytes?: number) => Promise<NativeBackupProbeResult>
      /** Streams the job's file from its signed link into `<folder>/Backups`, checked against `sha256` while writing and read back after. */
      deliver: (request: {
        share: NativeBackupShare
        url: string
        fileName: string
        sha256: string
        sizeBytes: number
      }) => Promise<NativeBackupDeliverResult>
      /** Deletes the file from `<folder>/Backups`; a file already gone counts as removed, an unreachable folder does not. */
      remove: (request: { share: NativeBackupShare; fileName: string }) => Promise<NativeBackupRemoveResult>
    }
  }
}
