/**
 * Fixture chain: `@playwright/test` → database → **electron** → auth → orders.
 * Adds `electronApp` (one launched app per worker), replaces `page` with
 * the app's main window, and reaches the main process for the clipboard and
 * the files the app downloads.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { createRequire } from 'node:module'
import { _electron as electron, type ElectronApplication, type Page } from '@playwright/test'
import { test as base } from './database'

// The `electron` package resolves to the path of the Electron binary.
const electronBinary = createRequire(import.meta.url)('electron') as string
const projectRoot = path.resolve(import.meta.dirname, '../..')

type WorkerFixtures = {
  /** One launched app per worker, closed when the worker ends. */
  electronApp: ElectronApplication
}

/**
 * The system clipboard, reached through the main process: the renderer's
 * `navigator.clipboard` is permission-gated, Electron's module is not.
 */
export type TestClipboard = {
  read(): Promise<string>
  clear(): Promise<void>
}

/** A download the app is about to start, saved without asking where. */
export type ExpectedDownload = {
  /** Resolves with the path of the saved file once the download has completed. */
  saved(): Promise<string>
}

/**
 * The files the app downloads, reached through the main process: Playwright's
 * `download` event does not fire in Electron, which asks where to save a
 * download in a dialog of its own. `next()` makes the main process save the
 * next download into a temporary folder instead.
 */
export type TestDownloads = {
  next(): Promise<ExpectedDownload>
}

type TestFixtures = {
  /** The app's main window (replaces Playwright's browser `page`). */
  page: Page
  /** What the app put on the system clipboard. */
  clipboard: TestClipboard
  /** The files the app downloads, saved into a temporary folder removed after the test. */
  downloads: TestDownloads
}

/**
 * Where the main process keeps the download handler a test armed, so the
 * fixture can remove it again if no download ever came. The handler and the
 * download it waits for live in the main process, between two `evaluate` calls.
 */
type MainProcessDownloads = typeof globalThis & {
  e2eDownloadListener?: (...args: unknown[]) => void
  e2eDownloadSaved?: Promise<string>
}

/** process.env without the undefined entries Playwright's launch() rejects. */
function launchEnv(): Record<string, string> {
  const env: Record<string, string> = {}
  for (const [key, value] of Object.entries(process.env)) {
    if (value != null) env[key] = value
  }
  // VS Code terminals export this; it turns the Electron binary into a
  // plain Node runtime and the launch never produces a window.
  delete env.ELECTRON_RUN_AS_NODE
  return env
}

/**
 * A fresh profile opens in German, and the suite reads English texts. The
 * logins are set to English themselves; this covers the sign-in screen, which
 * only has the language last used on the computer to go by.
 */
async function showInEnglish(page: Page): Promise<void> {
  await page.waitForLoadState('domcontentloaded')
  await page.evaluate(() => localStorage.setItem('pam.language', 'en'))
  await page.reload()
}

export const test = base.extend<TestFixtures, WorkerFixtures>({
  electronApp: [
    // eslint-disable-next-line no-empty-pattern -- Playwright fixtures declare dependencies by destructuring
    async ({}, use) => {
      // Fresh profile per worker: web storage (and with it the Supabase
      // session) never leaks between runs or into the developer's own profile.
      const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pam-e2e-'))
      const env = launchEnv()

      const args = [projectRoot, `--user-data-dir=${userDataDir}`]
      // Chromium refuses to start its sandbox as root (typical for WSL setups).
      if (process.getuid?.() === 0) args.push('--no-sandbox')

      const app = await electron.launch({ executablePath: electronBinary, args, cwd: projectRoot, env })
      await showInEnglish(await app.firstWindow())
      await use(app)
      await app.close()
      fs.rmSync(userDataDir, { recursive: true, force: true })
    },
    { scope: 'worker' },
  ],

  page: async ({ electronApp }, use) => {
    const page = await electronApp.firstWindow()
    await page.waitForLoadState('domcontentloaded')
    await use(page)
  },

  clipboard: async ({ electronApp }, use) => {
    await use({
      read: () => electronApp.evaluate(({ clipboard }) => clipboard.readText()),
      clear: () => electronApp.evaluate(({ clipboard }) => clipboard.writeText('')),
    })
  },

  downloads: async ({ electronApp }, use) => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'pam-e2e-downloads-'))
    let count = 0

    await use({
      next: async () => {
        count += 1
        const savePath = path.join(directory, `download-${count}`)
        // Armed before the test's click: this call returns once the handler is registered.
        await electronApp.evaluate(({ session }, target) => {
          const main = globalThis as MainProcessDownloads
          main.e2eDownloadSaved = new Promise<string>((resolve, reject) => {
            const listener = (_event: Electron.Event, item: Electron.DownloadItem) => {
              item.setSavePath(target)
              item.once('done', (_done, state) => (state === 'completed' ? resolve(target) : reject(new Error(state))))
            }
            main.e2eDownloadListener = listener as (...args: unknown[]) => void
            session.defaultSession.once('will-download', listener)
          })
        }, savePath)
        return {
          saved: () => electronApp.evaluate(() => (globalThis as MainProcessDownloads).e2eDownloadSaved ?? ''),
        }
      },
    })

    // A handler still armed (the app never downloaded) would take the next test's download.
    await electronApp.evaluate(({ session }) => {
      const main = globalThis as MainProcessDownloads
      if (main.e2eDownloadListener) session.defaultSession.removeListener('will-download', main.e2eDownloadListener)
      main.e2eDownloadListener = undefined
      main.e2eDownloadSaved = undefined
    })
    fs.rmSync(directory, { recursive: true, force: true })
  },
})

export { expect } from '@playwright/test'
