export type SendResult = 'sent' | 'cancelled'

/** True when the phone's share sheet can send files (Telegram, WhatsApp, AirDrop…). */
export function canShareFiles(file: File): boolean {
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })
}

/** Opens the share sheet. A closed sheet is "cancelled", not an error. */
export async function shareFile(file: File): Promise<SendResult> {
  try {
    await navigator.share({ files: [file], title: file.name })
    return 'sent'
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') return 'cancelled'
    throw e
  }
}

/** Saves the file through the browser's download. */
export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.append(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
