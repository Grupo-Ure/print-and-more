/**
 * How long the file's object URL is kept after the download starts. The
 * browser reads the blob after the click returns, so it is revoked only once
 * the download has had time to take it — the delay FileSaver, which the
 * production sheet's `doc.save` uses, waits too.
 */
const OBJECT_URL_LIFETIME_MS = 40_000

/**
 * Hands the content to the browser as a download under that name. The
 * desktop app asks where to save it; a browser tab saves it as it saves any
 * download. No bridge call.
 */
export function saveFile({ fileName, content, type }: { fileName: string; content: BlobPart; type: string }): void {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), OBJECT_URL_LIFETIME_MS)
}
