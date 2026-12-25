import { existsSync, readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { applyIcon, askedLook, deviceOf, iconUrl, LOOKS_WITH_ICON, savedLook } from '../src/lib/appicon'
import { SKINS } from '../src/screens/Looks'

const href = (rel: string) => document.querySelector(`link[rel="${rel}"]`)?.getAttribute('href')
beforeEach(() => { document.head.innerHTML = '<link rel="icon" href="a"><link rel="apple-touch-icon" href="b"><link rel="manifest" href="c">' })

describe('the icon goes with the look', () => {
  it('every look has its pictures, and index.html and the build know it', () => {
    expect(LOOKS_WITH_ICON).toEqual(SKINS)
    for (const k of SKINS) {
      for (const z of [180, 192, 512] as const) expect(existsSync('public/' + iconUrl(k, z)), k + z).toBe(true)
      expect(readFileSync('vite.config.ts', 'utf8')).toContain(`'${k}'`)
      expect(readFileSync('index.html', 'utf8')).toContain(k)
    }
  })
  it('changes all three links and remembers the look', () => {
    applyIcon('clay')
    expect([href('icon'), href('apple-touch-icon'), href('manifest')]).toEqual(['icons/clay-192.png', 'icons/clay-180.png', './manifest-clay.webmanifest'])
    expect(savedLook()).toBe('clay')
    applyIcon('midnight')
    expect(href('apple-touch-icon')).toBe('icons/midnight-180.png')
  })
  it('takes only looks it knows from the address, and tells an iPad from a Mac', () => {
    expect(askedLook('?look=paper')).toBe('paper')
    expect(askedLook('?look=../x')).toBeNull()
    expect(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)).toBe('ios')
    expect(deviceOf('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)).toBe('other')
    expect(deviceOf('Mozilla/5.0 (Linux; Android 15)', 5)).toBe('android')
  })
})
