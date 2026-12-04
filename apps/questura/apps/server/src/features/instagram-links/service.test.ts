import { describe, expect, it, vi } from 'vitest'

import { parseInstagramLinks, publicInstagramLinks, storedLinks } from './service'

describe('parseInstagramLinks', () => {
  it('keeps the order and trims reel links', () => {
    const result = parseInstagramLinks({
      links: [
        { relationTo: 'single-type-listicles', value: 21, reelUrl: ' https://www.instagram.com/reel/abc/ ' },
        { relationTo: 'articles', value: 69 },
      ],
    })
    expect(result).toEqual({
      links: [
        { relationTo: 'single-type-listicles', value: 21, reelUrl: 'https://www.instagram.com/reel/abc/' },
        { relationTo: 'articles', value: 69, reelUrl: null },
      ],
    })
  })

  it('refuses an unknown collection, a bad id and a non-Instagram reel link', () => {
    expect(parseInstagramLinks({ links: [{ relationTo: 'users', value: 1 }] })).toHaveProperty('error')
    expect(parseInstagramLinks({ links: [{ relationTo: 'articles', value: 'x' }] })).toHaveProperty('error')
    expect(
      parseInstagramLinks({ links: [{ relationTo: 'articles', value: 1, reelUrl: 'https://tiktok.com/x' }] }),
    ).toHaveProperty('error')
    expect(parseInstagramLinks({})).toHaveProperty('error')
  })
})

describe('storedLinks', () => {
  it('reads populated and bare relationships, skipping broken rows', () => {
    expect(
      storedLinks({
        links: [
          { page: { relationTo: 'articles', value: { id: 5 } }, reelUrl: null },
          { page: { relationTo: 'listicle-itineraries', value: 13 }, reelUrl: 'https://instagram.com/reel/z' },
          { page: null },
        ],
      }),
    ).toEqual([
      { relationTo: 'articles', value: 5, reelUrl: null },
      { relationTo: 'listicle-itineraries', value: 13, reelUrl: 'https://instagram.com/reel/z' },
    ])
  })
})

describe('publicInstagramLinks', () => {
  it('keeps the stored order, drops unpublished pages and repeats', async () => {
    const docs: Record<string, Record<string, unknown>[]> = {
      articles: [{ id: 69, title: 'Is Lima Safe?', slug: 'is-lima-safe', canonicalPath: '/peru/lima/safety/is-lima-safe' }],
      'single-type-listicles': [{ id: 21, title: 'Best Anticuchos', slug: 'best-anticuchos-in-lima', location: 'peru|lima' }],
    }
    const payload = {
      findGlobal: vi.fn(async () => ({
        links: [
          { page: { relationTo: 'single-type-listicles', value: 21 } },
          { page: { relationTo: 'articles', value: 70 } },
          { page: { relationTo: 'articles', value: 69 } },
          { page: { relationTo: 'single-type-listicles', value: 21 } },
        ],
      })),
      find: vi.fn(async ({ collection }: { collection: string }) => ({ docs: docs[collection] ?? [] })),
    }
    const cards = await publicInstagramLinks(payload as never)
    expect(cards.map((card) => [card.title, card.kind, card.href])).toEqual([
      ['Best Anticuchos', 'maps', '/peru/lima/maps/best-anticuchos-in-lima'],
      ['Is Lima Safe?', 'articles', '/peru/lima/safety/is-lima-safe'],
    ])
  })
})
