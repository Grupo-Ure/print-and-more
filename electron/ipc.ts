import fs from 'node:fs/promises'
import path from 'node:path'
import { BrowserWindow, dialog, ipcMain, shell } from 'electron'
import { consumePendingOrderId } from './deepLinks'

type RevealResult = { ok: true } | { ok: false; error: string }

type ReadFileResult = { ok: true; data: Uint8Array } | { ok: false; error: string }

const MAX_PATH_LENGTH = 2000
const MAX_URL_LENGTH = 4000
// A proof copied for the customer's approval page; anything larger is not a
// proof but a production file, and would only stall the upload.
const MAX_READ_MEGABYTES = 100
const MAX_READ_BYTES = MAX_READ_MEGABYTES * 1024 * 1024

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
    if (!isSanePath(rawPath)) return { ok: false, error: 'Invalid path.' }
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
        return { ok: false, error: 'The folder could not be opened.' }
      }
      return { ok: true }
    }

    return {
      ok: false,
      error: 'The file or its folder cannot be found. Check that the network share is connected.',
    }
  })

  // Hands a URL to the system browser — used for the OAuth sign-in leg, which
  // must not happen inside the app window. https only: a renderer must never
  // be able to launch an arbitrary program via file: or a foreign scheme.
  ipcMain.handle('shell:open-external', async (_event, rawUrl: unknown): Promise<RevealResult> => {
    if (typeof rawUrl !== 'string' || rawUrl.length === 0 || rawUrl.length > MAX_URL_LENGTH) {
      return { ok: false, error: 'Invalid URL.' }
    }
    let parsed: URL
    try {
      parsed = new URL(rawUrl)
    } catch {
      return { ok: false, error: 'Invalid URL.' }
    }
    if (parsed.protocol !== 'https:') return { ok: false, error: 'Only https links can be opened.' }

    await shell.openExternal(rawUrl)
    return { ok: true }
  })

  // Hands a linked file's bytes to the renderer, which uploads a copy for the
  // customer's approval page — the edge function cannot reach the share. Only
  // a plain file is read; a path that climbs out with `..` is refused outright.
  ipcMain.handle('fs:read-file', async (_event, rawPath: unknown): Promise<ReadFileResult> => {
    if (!isSanePath(rawPath)) return { ok: false, error: 'Invalid path.' }
    const target =
      process.platform === 'win32' ? rawPath.trim().replace(/\//g, '\\') : rawPath.trim()
    if (target.split(/[\\/]/).includes('..')) return { ok: false, error: 'Invalid path.' }

    let size: number
    try {
      const stat = await fs.stat(target)
      if (!stat.isFile()) return { ok: false, error: 'Not a file.' }
      size = stat.size
    } catch {
      return {
        ok: false,
        error: 'The file cannot be found. Check that it still exists and that the network share is connected.',
      }
    }
    if (size > MAX_READ_BYTES) {
      return { ok: false, error: `The file is too large to send for approval (at most ${MAX_READ_MEGABYTES} MB).` }
    }

    try {
      return { ok: true, data: new Uint8Array(await fs.readFile(target)) }
    } catch {
      return { ok: false, error: 'The file could not be read.' }
    }
  })

  ipcMain.handle('deeplink:consume-pending', (): string | null => consumePendingOrderId())

  ipcMain.handle('dialog:pick-files', async (event): Promise<string[]> => {
    const win = BrowserWindow.fromWebContents(event.sender)
    const options = {
      title: 'Select files to link',
      properties: ['openFile' as const, 'multiSelections' as const],
    }
    const result = win ? await dialog.showOpenDialog(win, options) : await dialog.showOpenDialog(options)
    return result.canceled ? [] : result.filePaths
  })
}
