import { existsSync, readFileSync } from 'node:fs'
import { beforeEach, describe, expect, it } from 'vitest'
import { applyIcon, askedLook, deviceOf, iconOf, iconThumb, iconUrl, savedLook } from '../src/lib/appicon'
import { ICON_IDS, LOOK_ICONS, PET_ICONS, type IconId } from '../src/lib/iconlist'
import { CRITTERS } from '../src/lib/critters'
import { SKINS } from '../src/screens/Looks'

const href = (rel: string) => document.querySelector(`link[rel="${rel}"]`)?.getAttribute('href')
beforeEach(() => { document.head.innerHTML = '<link rel="icon" href="a"><link rel="apple-touch-icon" href="b"><link rel="manifest" href="c">' })

describe('the icon of the app', () => {
  it('every icon has its pictures, and index.html knows it by name', () => {
    expect([...LOOK_ICONS]).toEqual(SKINS)
    const inline = /\^\(([a-z|]+)\)\$/.exec(readFileSync('index.html', 'utf8'))![1].split('|')
    expect(['glass', ...inline].sort()).toEqual([...ICON_IDS].sort())
    expect(new Set(ICON_IDS).size).toBe(ICON_IDS.length)
    expect([...PET_ICONS].sort()).toEqual(Object.keys(CRITTERS).sort())
    for (const k of ICON_IDS) {
      expect(k).toMatch(/^[a-z]+$/) // the service worker takes only such names
      for (const z of [180, 192, 512] as const) expect(existsSync('public/' + iconUrl(k, z)), k + z).toBe(true)
      expect(existsSync('public/' + iconThumb(k)), k).toBe(true)
    }
  })
  it('does not depend on the look: without a choice the device keeps what it has', () => {
    localStorage.clear()
    expect(iconOf({})).toBe('glass')
    localStorage.setItem('familyhub:icon', 'paper')
    expect(iconOf({ skin: 'clay' } as never)).toBe('paper')
    expect(iconOf({ icon: 'fox' })).toBe('fox')
    expect(iconOf({ icon: 'from-a-newer-version' as IconId })).toBe('paper')
    expect(askedLook('?look=window')).toBe('window')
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
