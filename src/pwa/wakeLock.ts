/** What a held screen lock needs: release it, and hear when the browser drops it. */
export interface Lock {
  release(): Promise<void>
  addEventListener(type: 'release', listener: () => void): void
}

/** The browser parts the keeper uses; tests pass fakes. */
export interface WakeEnv {
  request(): Promise<Lock>
  visible(): boolean
  onVisibilityChange(listener: () => void): void
}

export interface KeepAwake {
  /** Turns keeping the screen on or off. */
  set(on: boolean): Promise<void>
  /** True while a lock is held. */
  held(): boolean
}

/**
 * Keeps the screen on while the switch is on and the app is visible.
 * The browser drops the lock when the app is hidden; it is asked for again
 * when the app is shown. Refused requests (low battery, no permission) are ignored.
 */
export function createKeepAwake(env: WakeEnv): KeepAwake {
  let on = false
  let lock: Lock | null = null
  let asking = false

  async function acquire(): Promise<void> {
    if (!on || lock || asking || !env.visible()) return
    asking = true
    try {
      const got = await env.request()
      got.addEventListener('release', () => {
        if (lock === got) lock = null
      })
      lock = got
      if (!on) await drop()
    } catch {
      // Refused: the screen sleeps as usual.
    } finally {
      asking = false
    }
  }

  async function drop(): Promise<void> {
    const held = lock
    lock = null
    await held?.release().catch(() => {})
  }

  env.onVisibilityChange(() => {
    if (env.visible()) void acquire()
  })

  return {
    async set(next) {
      on = next
      await (on ? acquire() : drop())
    },
    held: () => lock !== null,
  }
}

type WakeNavigator = Navigator & { wakeLock?: { request(type: 'screen'): Promise<Lock> } }

/** True when the browser has the Screen Wake Lock API. */
export function wakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator
}

/**
 * True on an iPhone or iPad before iOS 18.4 when installed to the Home Screen.
 * There the lock is granted but the screen still sleeps (WebKit bug 254545).
 * An iPad that reports itself as a Mac hides its version: not flagged.
 */
export function wakeLockBrokenOnIos(userAgent: string, standalone: boolean): boolean {
  if (!standalone) return false
  const m = /\bOS (\d+)_(\d+)(?:_\d+)? like Mac OS X/.exec(userAgent)
  if (!m) return false
  const [major, minor] = [Number(m[1]), Number(m[2])]
  return major < 18 || (major === 18 && minor < 4)
}

let shared: KeepAwake | null = null

/** The app's one keeper, bound to the real browser. */
export function keepAwake(): KeepAwake {
  shared ??= createKeepAwake({
    request: () => (navigator as WakeNavigator).wakeLock!.request('screen'),
    visible: () => document.visibilityState === 'visible',
    onVisibilityChange: (listener) => document.addEventListener('visibilitychange', listener),
  })
  return shared
}
