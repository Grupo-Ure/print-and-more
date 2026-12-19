import fs from 'node:fs/promises'
import path from 'node:path'
import { BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { consumePendingOrderId } from './deepLinks'
import type { Failure } from './failures'

type RevealResult = { ok: true } | ({ ok: false } & Failure)

type ReadFileResult = { ok: true; data: Uint8Array } | ({ ok: false } & Failure)

/** Why a URL was not handed to the system browser. Only a defect causes either, so neither has a sentence. */
type OpenExternalResult = { ok: true } | { ok: false; code: 'INVALID_URL' | 'NOT_HTTPS' }

/** The longest title a native dialog is given. */
const MAX_TITLE_LENGTH = 200

const MAX_PATH_LENGTH = 2000
const MAX_URL_LENGTH = 4000
// A proof copied for the customer's approval page; anything larger is not a
// proof but a production file, and would only stall the upload.
const MAX_READ_MEGABYTES = 100
const MAX_READ_BYTES = MAX_READ_MEGABYTES * 1024 * 1024

/** The title the renderer worded for a native dialog; without one the system's own shows. */
function dialogTitle(raw: unknown): string | undefined {
  return typeof raw === 'string' && raw.length > 0 && raw.length <= MAX_TITLE_LENGTH ? raw : undefined
}

function isSanePath(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const trimmed = value.trim()
  if (trimmed.length === 0 || trimmed.length > MAX_PATH_LENGTH) return false
  for (const char of trimmed) {
    if (char.charCodeAt(0) < 0x20) return false
  }
  return true
}

async function exists(target: string): Promise<boolean> {
  try {
    await fs.stat(target)
    return true
  } catch {
    return false
  }
}

export function registerIpcHandlers(): void {
  ipcMain.handle('shell:reveal-path', async (_event, rawPath: unknown): Promise<RevealResult> => {
    if (!isSanePath(rawPath)) return { ok: false, code: 'INVALID_PATH' }
    const target =
      process.platform === 'win32' ? rawPath.trim().replace(/\//g, '\\') : rawPath.trim()

    if (await exists(target)) {
      shell.showItemInFolder(target)
      return { ok: true }
    }

    const parent = path.dirname(target)
    if (parent !== target && (await exists(parent))) {
      const openError = await shell.openPath(parent)
      if (openError) {
        // The system's own text stays out of the app's screens.
        console.error('shell.openPath failed', openError)
        return { ok: false, code: 'FOLDER_NOT_OPENED' }
      }
      return { ok: true }
    }

    return { ok: false, code: 'PATH_NOT_FOUND' }
  })

  // Hands a URL to the system browser — used for the OAuth sign-in leg, which
  // must not happen inside the app window. https only: a renderer must never
  // be able to launch an arbitrary program via file: or a foreign scheme.
  ipcMain.handle('shell:open-external', async (_event, rawUrl: unknown): Promise<OpenExternalResult> => {
    if (typeof rawUrl !== 'string' || rawUrl.length === 0 || rawUrl.length > MAX_URL_LENGTH) {
      return { ok: false, code: 'INVALID_URL' }
    }
    let parsed: URL
    try {
      parsed = new URL(rawUrl)
    } catch {
      return { ok: false, code: 'INVALID_URL' }
    }
    if (parsed.protocol !== 'https:') return { ok: false, code: 'NOT_HTTPS' }

    await shell.openExternal(rawUrl)
    return { ok: true }
  })

  // Hands a linked file's bytes to the renderer, which uploads a copy for the
  // customer's approval page — the edge function cannot reach the share. Only
  // a plain file is read; a path that climbs out with `..` is refused outright.
  ipcMain.handle('fs:read-file', async (_event, rawPath: unknown): Promise<ReadFileResult> => {
    if (!isSanePath(rawPath)) return { ok: false, code: 'INVALID_PATH' }
    const target =
      process.platform === 'win32' ? rawPath.trim().replace(/\//g, '\\') : rawPath.trim()
    if (target.split(/[\\/]/).includes('..')) return { ok: false, code: 'INVALID_PATH' }

    let size: number
    try {
      const stat = await fs.stat(target)
      if (!stat.isFile()) return { ok: false, code: 'NOT_A_FILE' }
      size = stat.size
    } catch {
      return { ok: false, code: 'FILE_NOT_FOUND' }
    }
    if (size > MAX_READ_BYTES) {
      return { ok: false, code: 'FILE_TOO_LARGE', params: { megabytes: MAX_READ_MEGABYTES } }
    }

    try {
      return { ok: true, data: new Uint8Array(await fs.readFile(target)) }
    } catch {
      return { ok: false, code: 'FILE_NOT_READ' }
    }
  })

  ipcMain.handle('deeplink:consume-pending', (): string | null => consumePendingOrderId())

  ipcMain.handle('dialog:pick-files', async (event, rawTitle: unknown): Promise<string[]> => {
    const win = BrowserWindow.fromWebContents(event.sender)
    const options = {
      title: dialogTitle(rawTitle),
      properties: ['openFile' as const, 'multiSelections' as const],
    }
    const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
    return result.canceled ? [] : result.filePaths
  })
}
