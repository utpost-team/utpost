import { describe, it, expect } from 'vitest'
import { heroImage } from './heroImage'

describe('heroImage', () => {
  it('ger src och srcset i tre bredder', () => {
    const img = heroImage('hero-1.jpg')!
    expect(img.src).toMatch(/hero-1-800[^ ]*\.webp/)
    expect(img.srcset.split(', ')).toHaveLength(3)
    expect(img.srcset).toMatch(/hero-1-480[^ ]*\.webp[^ ]* 480w/)
  })

  it('fördelar de 40 guiderna på sex illustrationer', () => {
    expect(heroImage('hero-7.jpg')!.src).toMatch(/hero-1-800/)
    expect(heroImage('hero-12.jpg')!.src).toMatch(/hero-6-800/)
    expect(heroImage('hero-40.jpg')!.src).toMatch(/hero-4-800/)
  })

  it('ger null för okända namn och för inget namn', () => {
    expect(heroImage(null)).toBeNull()
    expect(heroImage('start.jpg')).toBeNull()
    expect(heroImage('hero-1.png')).toBeNull()
  })
})
