import { describe, expect, it } from 'vitest'
import { createKeepAwake, type Lock } from './wakeLock'

function fakeEnv() {
  const env = {
    shown: true,
    refuse: false,
    requests: 0,
    releases: 0,
    locks: [] as { dropByBrowser(): void }[],
    listener: (() => {}) as () => void,
    request: async (): Promise<Lock> => {
      env.requests++
      if (env.refuse) throw new Error('NotAllowedError')
      let onRelease = () => {}
      const lock: Lock & { dropByBrowser(): void } = {
        release: async () => {
          env.releases++
          onRelease()
        },
        addEventListener: (_type, l) => (onRelease = l),
        dropByBrowser: () => onRelease(),
      }
      env.locks.push(lock)
      return lock
    },
    visible: () => env.shown,
    onVisibilityChange: (l: () => void) => (env.listener = l),
    /** The app goes to the background or comes back. */
    show(shown: boolean) {
      env.shown = shown
      if (!shown) env.locks.at(-1)?.dropByBrowser()
      env.listener()
    },
  }
  return env
}

const tick = () => new Promise((r) => setTimeout(r))

describe('keep awake', () => {
  it('holds nothing while off', async () => {
    const env = fakeEnv()
    const keeper = createKeepAwake(env)
    env.show(false)
    env.show(true)
    await tick()
    expect(env.requests).toBe(0)
    expect(keeper.held()).toBe(false)
  })

  it('asks for a lock when turned on and releases it when turned off', async () => {
    const env = fakeEnv()
    const keeper = createKeepAwake(env)
    await keeper.set(true)
    expect(env.requests).toBe(1)
    expect(keeper.held()).toBe(true)
    await keeper.set(false)
    expect(env.releases).toBe(1)
    expect(keeper.held()).toBe(false)
  })

  it('asks again when the app comes back to the screen', async () => {
    const env = fakeEnv()
    const keeper = createKeepAwake(env)
    await keeper.set(true)
    env.show(false)
    expect(keeper.held()).toBe(false)
    env.show(true)
    await tick()
    expect(env.requests).toBe(2)
    expect(keeper.held()).toBe(true)
  })

  it('waits until visible when turned on in the background', async () => {
    const env = fakeEnv()
    env.shown = false
    const keeper = createKeepAwake(env)
    await keeper.set(true)
    expect(env.requests).toBe(0)
    env.show(true)
    await tick()
    expect(keeper.held()).toBe(true)
  })

  it('asks once when turned on twice', async () => {
    const env = fakeEnv()
    const keeper = createKeepAwake(env)
    await Promise.all([keeper.set(true), keeper.set(true)])
    expect(env.requests).toBe(1)
  })

  it('drops a lock that arrives after it was turned off', async () => {
    const env = fakeEnv()
    const keeper = createKeepAwake(env)
    const asked = keeper.set(true)
    await keeper.set(false)
    await asked
    expect(keeper.held()).toBe(false)
    expect(env.releases).toBe(1)
  })

  it('ignores a refused request', async () => {
    const env = fakeEnv()
    env.refuse = true
    const keeper = createKeepAwake(env)
    await keeper.set(true)
    expect(keeper.held()).toBe(false)
  })
})
