import { describe, expect, it } from 'vitest'
import indexHtml from '../../index.html?raw'

// Splash files as data URLs, keyed "splash/<name>.png".
const files = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../../public/splash/*.png', { query: '?inline', import: 'default', eager: true })).map(
    ([path, url]) => [path.replace('../../public/', ''), url],
  ),
)

/** Each splash <link>: file and the screen it is for, in CSS pixels. */
const links = [...indexHtml.matchAll(/<link rel="apple-touch-startup-image" href="([^"]+)" media="([^"]+)"/g)].map(([, href, media]) => {
  const [, width, height, ratio] = media.match(/device-width: (\d+)px\) and \(device-height: (\d+)px\) and \(-webkit-device-pixel-ratio: (\d)\) and \(orientation: portrait\)/)!
  return { href, width: +width, height: +height, ratio: +ratio }
})

/** Width and height from a PNG header. */
function pngSize(href: string): [number, number] {
  const bytes = Uint8Array.from(atob(files[href].split(',')[1]), (c) => c.charCodeAt(0))
  const view = new DataView(bytes.buffer)
  return [view.getUint32(16), view.getUint32(20)]
}

describe('iOS splash screens', () => {
  it('cover current iPhones, each screen once', () => {
    expect(links.length).toBeGreaterThanOrEqual(10)
    const screens = links.map((l) => `${l.width}x${l.height}@${l.ratio}`)
    expect(new Set(screens).size).toBe(screens.length)
  })

  it('point at a PNG of the screen size in device pixels', () => {
    for (const link of links) {
      expect(pngSize(link.href), link.href).toEqual([link.width * link.ratio, link.height * link.ratio])
    }
  })

  it('leave no unused file', () => {
    expect(Object.keys(files).sort()).toEqual(links.map((l) => l.href).sort())
  })
})
