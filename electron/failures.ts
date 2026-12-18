/**
 * Why a call from the renderer failed: a stable code and the values its
 * sentence needs. The main process says nothing itself — the renderer words
 * the code from the text catalog (`desktop.failure`), in the user's language.
 * Mirrored for the renderer in src/types/electron-api.d.ts.
 */
export type FailureCode =
  // A linked file: revealing it, reading it.
  | 'INVALID_PATH'
  | 'FOLDER_NOT_OPENED'
  | 'PATH_NOT_FOUND'
  | 'NOT_A_FILE'
  | 'FILE_NOT_FOUND'
  | 'FILE_TOO_LARGE'
  | 'FILE_NOT_READ'
  // The shop folder: naming it, picking it, reaching it.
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
  // A backup: bringing it to the shop folder, deleting it from it.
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

/** A failure as it crosses to the renderer; `params` fills the placeholders of the code's sentence. */
export type Failure = { code: FailureCode; params?: Record<string, string | number> }
