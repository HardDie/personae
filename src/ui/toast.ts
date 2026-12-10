import { writable } from 'svelte/store'

export interface Toast {
  message: string
  actionLabel?: string
  action?: () => void
}

export const toast = writable<Toast | null>(null)

let timer: ReturnType<typeof setTimeout> | undefined

export function showToast(t: Toast, ms = 6000): void {
  clearTimeout(timer)
  toast.set(t)
  timer = setTimeout(() => toast.set(null), ms)
}
