import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.mock('payload', async (importOriginal) => {
  const actual = await importOriginal<typeof import('payload')>()

  return {
    ...actual,
    getPayload: vi.fn(),
  }
})

vi.mock('@/features/auth/lib/auth-middleware', () => ({
  authenticateRequest: vi.fn(),
  getCorsHeaders: vi.fn(() => ({})),
  handleCorsOptions: vi.fn(),
}))

import { GET as getPublicCountryCities } from '@/app/api/public/countries/[country]/cities/route'
import {
  GET as getPublicLocationMenu,
  OPTIONS as optionsPublicLocationMenu,
} from '@/app/api/public/locations/menu/route'
import { POST as resetAllHomepageContent } from '@/app/api/homepage-featured-content/reset/route'
import { POST as publishMainHomepage } from '@/app/api/homepage-featured-content/publish/route'
import { POST as publishLocationHomepage } from '@/app/api/location-homepages/[id]/publish/route'
import { POST as addMainHomepageBlock } from '@/app/api/homepage-featured-content/blocks/route'
import { PATCH as reorderLocationHomepageBlocks } from '@/app/api/location-homepages/[id]/blocks/route'
import { GET as getPublicLocationHomepage } from '@/app/api/public/location-homepages/[country]/[city]/route'
import { GET as getPublicMainHomepage } from '@/app/api/public/main-homepage/route'
import { authenticateRequest } from '@/features/auth/lib/auth-middleware'
import { getPayload } from 'payload'

describe('location homepage routes', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // The public endpoint must expose the blocks and the location's public
  // identity, and nothing else — no draft blocks, no isEnabled, no revision
  // history. It returned the whole editorial document once; the shape below
  // is the whitelist that replaced it.
  it('returns only the public shape from the public location homepage endpoint', async () => {
    const payload = {
      find: vi.fn()
        .mockResolvedValueOnce({
          totalDocs: 1,
          docs: [
            {
              id: 10,
              locationKey: 'peru|lima',
              level: 'city',
              country: 'peru',
              city: 'lima',
              countryName: 'Peru',
              cityName: 'Lima',
            },
          ],
        })
        .mockResolvedValueOnce({
          totalDocs: 1,
          docs: [
            {
              id: 20,
              isEnabled: true,
              location: { id: 10, locationKey: 'peru|lima', level: 'city' },
              pageBlocks: [],
            },
          ],
        }),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await getPublicLocationHomepage(
      new Request('http://localhost:4000/api/public/location-homepages/peru/lima') as never,
      { params: Promise.resolve({ country: 'peru', city: 'lima' }) },
    )
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toEqual({
      location: {
        id: 10,
        locationKey: 'peru|lima',
        level: 'city',
        countryName: 'Peru',
        cityName: 'Lima',
        neighborhoodName: null,
        label: 'Lima, Peru',
        countryCode: 'PE',
      },
      pageBlocks: [],
    })
    expect(payload.find).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        collection: 'location-homepages',
        depth: 0,
      }),
    )
  })

  // questurian.com rendered nothing for a published main homepage because no
  // public endpoint served it (2026-10-11). Only the published snapshot may
  // leave the server; the editor's draft never does.
  it('serves the published main homepage blocks and never the draft', async () => {
    const payload = {
      findGlobal: vi.fn().mockResolvedValue({
        draftPageBlocks: [
          { id: 'draft-1', blockType: 'newsletter-signup', sectionHeading: 'Unpublished draft' },
        ],
        publishedPageBlocks: [
          { id: 'pub-1', blockType: 'newsletter-signup', sectionHeading: 'Published heading' },
        ],
      }),
      find: vi.fn(),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await getPublicMainHomepage(
      new Request('http://localhost:4000/api/public/main-homepage') as never,
    )
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.location).toBeNull()
    expect(data.pageBlocks).toHaveLength(1)
    expect(data.pageBlocks[0]).toMatchObject({
      blockType: 'newsletter-signup',
      sectionHeading: 'Published heading',
    })
    expect(JSON.stringify(data)).not.toContain('Unpublished draft')
    expect(payload.findGlobal).toHaveBeenCalledWith(
      expect.objectContaining({ slug: 'main-homepage' }),
    )
  })

  it('returns public city pages for a country hub', async () => {
    const payload = {
      find: vi.fn()
        .mockResolvedValueOnce({
          totalDocs: 1,
          docs: [{ id: 1, locationKey: 'peru', level: 'country', countryName: 'Peru' }],
        })
        .mockResolvedValueOnce({
          totalDocs: 2,
          docs: [
            {
              id: 10,
              locationKey: 'peru|lima',
              level: 'city',
              parentKey: 'peru',
              city: 'lima',
              cityName: 'Lima',
            },
            {
              id: 11,
              locationKey: 'peru|cusco',
              level: 'city',
              parentKey: 'peru',
              city: 'cusco',
              cityName: 'Cusco',
            },
          ],
        }),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await getPublicCountryCities(
      new Request('http://localhost:4000/api/public/countries/peru/cities') as never,
      { params: Promise.resolve({ country: 'peru' }) },
    )
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toEqual({
      country: { slug: 'peru', name: 'Peru' },
      cities: [
        { slug: 'cusco', name: 'Cusco', href: '/peru/cusco' },
        { slug: 'lima', name: 'Lima', href: '/peru/lima' },
      ],
    })
    expect(payload.find).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({
        collection: 'locations',
        where: {
          and: [
            { level: { equals: 'city' } },
            { parentKey: { equals: 'peru' } },
          ],
        },
      }),
    )
  })

  it('returns CORS headers for the public location menu', async () => {
    const payload = {
      find: vi.fn()
        .mockResolvedValueOnce({
          totalDocs: 1,
          docs: [{ id: 1, locationKey: 'peru', level: 'country', countryName: 'Peru' }],
        })
        .mockResolvedValueOnce({
          totalDocs: 1,
          docs: [
            {
              id: 10,
              locationKey: 'peru|lima',
              level: 'city',
              country: 'peru',
              city: 'lima',
              countryName: 'Peru',
              cityName: 'Lima',
            },
          ],
        })
        .mockResolvedValueOnce({ docs: [{ location: 'peru|lima' }] })
        .mockResolvedValueOnce({ docs: [] })
        .mockResolvedValueOnce({ docs: [] })
        .mockResolvedValueOnce({ docs: [] }),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await getPublicLocationMenu(new Request(
      'http://localhost:4000/api/public/locations/menu',
      { headers: { origin: 'http://localhost:3000' } },
    ) as never)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:3000')
    expect(data.countries).toEqual([
      {
        locationKey: 'peru',
        label: 'Peru',
        countryCode: 'PE',
        href: '/peru',
        cities: [{ locationKey: 'peru|lima', label: 'Lima', href: '/peru/lima' }],
      },
    ])
  })

  it('omits empty cities and countries, and keeps a city whose homepage has blocks', async () => {
    const payload = {
      find: vi.fn()
        .mockResolvedValueOnce({
          docs: [
            { id: 1, locationKey: 'mexico', level: 'country', countryName: 'Mexico' },
            { id: 2, locationKey: 'brazil', level: 'country', countryName: 'Brazil' },
            { id: 3, locationKey: 'peru', level: 'country', countryName: 'Peru' },
          ],
        })
        .mockResolvedValueOnce({
          docs: [
            {
              id: 11,
              locationKey: 'mexico|mexico-city',
              level: 'city',
              country: 'mexico',
              city: 'mexico-city',
              countryName: 'Mexico',
              cityName: 'Mexico City',
            },
            {
              id: 12,
              locationKey: 'brazil|rio-de-janeiro',
              level: 'city',
              country: 'brazil',
              city: 'rio-de-janeiro',
              countryName: 'Brazil',
              cityName: 'Rio de Janeiro',
            },
            {
              id: 10,
              locationKey: 'peru|lima',
              level: 'city',
              country: 'peru',
              city: 'lima',
              countryName: 'Peru',
              cityName: 'Lima',
            },
          ],
        })
        .mockResolvedValueOnce({ docs: [{ location: 'peru|lima' }] })
        .mockResolvedValueOnce({ docs: [] })
        .mockResolvedValueOnce({ docs: [] })
        .mockResolvedValueOnce({
          docs: [{ location: 11, publishedPageBlocks: [{ blockType: 'article-list' }] }],
        }),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await getPublicLocationMenu(new Request(
      'http://localhost:4000/api/public/locations/menu',
      { headers: { origin: 'http://localhost:3000' } },
    ) as never)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data.countries).toEqual([
      {
        locationKey: 'mexico',
        label: 'Mexico',
        countryCode: 'MX',
        href: '/mexico',
        cities: [{ locationKey: 'mexico|mexico-city', label: 'Mexico City', href: '/mexico/mexico-city' }],
      },
      {
        locationKey: 'peru',
        label: 'Peru',
        countryCode: 'PE',
        href: '/peru',
        cities: [{ locationKey: 'peru|lima', label: 'Lima', href: '/peru/lima' }],
      },
    ])
  })

  it('handles CORS preflight for the public location menu', () => {
    const response = optionsPublicLocationMenu(new Request(
      'http://localhost:4000/api/public/locations/menu',
      { method: 'OPTIONS', headers: { origin: 'http://localhost:3000' } },
    ) as never)

    expect(response.status).toBe(200)
    expect(response.headers.get('access-control-allow-origin')).toBe('http://localhost:3000')
  })

  it('404s country city listing for an unknown country', async () => {
    const payload = {
      find: vi.fn().mockResolvedValueOnce({
        totalDocs: 0,
        docs: [],
      }),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await getPublicCountryCities(
      new Request('http://localhost:4000/api/public/countries/atlantis/cities') as never,
      { params: Promise.resolve({ country: 'atlantis' }) },
    )
    const data = await response.json()

    expect(response.status).toBe(404)
    expect(data.message).toBe('Country not found.')
    expect(payload.find).toHaveBeenCalledTimes(1)
  })

  it('404s country city listing when no cities exist', async () => {
    const payload = {
      find: vi.fn()
        .mockResolvedValueOnce({
          totalDocs: 1,
          docs: [{ id: 1, locationKey: 'peru', level: 'country', countryName: 'Peru' }],
        })
        .mockResolvedValueOnce({
          totalDocs: 0,
          docs: [],
        }),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await getPublicCountryCities(
      new Request('http://localhost:4000/api/public/countries/peru/cities') as never,
      { params: Promise.resolve({ country: 'peru' }) },
    )
    const data = await response.json()

    expect(response.status).toBe(404)
    expect(data.message).toBe('No cities found.')
  })

  it('returns lean data for location homepage block reorder', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue({
      user: { role: 'editor' },
      error: null,
      status: 200,
    } as never)
    const payload = {
      findByID: vi.fn().mockResolvedValue({
        id: 10,
        pageBlocks: [
          { id: 'a', blockType: 'newsletter-signup', items: [] },
          { id: 'b', blockType: 'newsletter-signup', items: [] },
        ],
      }),
      update: vi.fn().mockResolvedValue({
        id: 10,
        pageBlocks: [
          { id: 'b', blockType: 'newsletter-signup', items: [] },
          { id: 'a', blockType: 'newsletter-signup', items: [] },
        ],
      }),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await reorderLocationHomepageBlocks(new Request(
      'http://localhost:4000/api/location-homepages/10/blocks?response=lean',
      {
        method: 'PATCH',
        body: JSON.stringify({ orderedBlockIds: ['b', 'a'] }),
      },
    ) as never, { params: Promise.resolve({ id: '10' }) })
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toEqual({ orderedBlockIds: ['b', 'a'] })
    expect(payload.findByID).toHaveBeenCalledWith(expect.objectContaining({ depth: 0 }))
    expect(payload.update).toHaveBeenCalledWith(expect.objectContaining({ depth: 0 }))
  })

  it('persists a string id when adding a main homepage JSON block', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue({
      user: { role: 'editor' },
      error: null,
      status: 200,
    } as never)
    const payload = {
      findGlobal: vi.fn().mockResolvedValue({
        draftPageBlocks: [],
        publishedPageBlocks: [],
        publishedRevision: 0,
      }),
      updateGlobal: vi.fn().mockImplementation(({ data }) => Promise.resolve({
        ...data,
        publishedRevision: 0,
      })),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await addMainHomepageBlock(new Request(
      'http://localhost:4000/api/homepage-featured-content/blocks',
      {
        method: 'POST',
        body: JSON.stringify({ blockType: 'newsletter-signup', slotCount: 0 }),
      },
    ) as never)
    const data = await response.json()

    expect(response.status).toBe(201)
    expect(data.pageBlocks[0].id).toEqual(expect.any(String))
    expect(data.pageBlocks[0].id).not.toBe('')
    expect(payload.updateGlobal).toHaveBeenCalledWith(expect.objectContaining({
      data: {
        draftPageBlocks: [expect.objectContaining({ id: data.pageBlocks[0].id })],
      },
    }))
  })

  it('adds a block to the Eat page, not the main homepage, when ?page=eat', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue({
      user: { role: 'editor' },
      error: null,
      status: 200,
    } as never)
    const payload = {
      findGlobal: vi.fn().mockResolvedValue({
        draftPageBlocks: [],
        publishedPageBlocks: [],
        publishedRevision: 0,
      }),
      updateGlobal: vi.fn().mockImplementation(({ data }) => Promise.resolve({
        ...data,
        publishedRevision: 0,
      })),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await addMainHomepageBlock(new Request(
      'http://localhost:4000/api/homepage-featured-content/blocks?page=eat',
      {
        method: 'POST',
        body: JSON.stringify({ blockType: 'newsletter-signup', slotCount: 0 }),
      },
    ) as never)

    expect(response.status).toBe(201)
    expect(payload.findGlobal).toHaveBeenCalledWith(expect.objectContaining({ slug: 'eat-page' }))
    expect(payload.updateGlobal).toHaveBeenCalledWith(expect.objectContaining({ slug: 'eat-page' }))
    expect(payload.updateGlobal).not.toHaveBeenCalledWith(expect.objectContaining({ slug: 'main-homepage' }))
  })

  it('rejects an unknown ?page=', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue({
      user: { role: 'editor' },
      error: null,
      status: 200,
    } as never)

    const response = await addMainHomepageBlock(new Request(
      'http://localhost:4000/api/homepage-featured-content/blocks?page=shop',
      {
        method: 'POST',
        body: JSON.stringify({ blockType: 'newsletter-signup', slotCount: 0 }),
      },
    ) as never)

    expect(response.status).toBe(400)
  })

  it('clears only drafts, never what readers see, for every homepage', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue({
      user: { role: 'editor' },
      error: null,
      status: 200,
    } as never)
    const payload = {
      find: vi.fn().mockResolvedValue({
        docs: [{ id: 10 }, { id: 20 }],
      }),
      update: vi.fn().mockResolvedValue({}),
      updateGlobal: vi.fn().mockResolvedValue({}),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await resetAllHomepageContent(new Request(
      'http://localhost:4000/api/homepage-featured-content/reset',
      { method: 'POST' },
    ) as never)
    const data = await response.json()

    expect(response.status).toBe(200)
    expect(data).toEqual({ locationHomepagesCleared: 2 })
    expect(payload.update).toHaveBeenCalledTimes(2)
    expect(payload.update).toHaveBeenCalledWith(expect.objectContaining({
      collection: 'location-homepages',
      id: 10,
      data: {
        pageBlocks: [],
        draftPageBlocks: [],
      },
    }))
    // The live main homepage is never emptied: questurian.com has no fallback.
    expect(payload.updateGlobal).toHaveBeenCalledWith(expect.objectContaining({
      slug: 'main-homepage',
      data: { draftPageBlocks: [] },
    }))
  })

  it('refuses to publish an empty main homepage', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue({
      user: { id: 1, role: 'editor' },
      error: null,
      status: 200,
    } as never)
    const payload = {
      findGlobal: vi.fn().mockResolvedValue({
        draftPageBlocks: [],
        publishedPageBlocks: [{ blockType: 'newsletter-signup' }],
      }),
      updateGlobal: vi.fn(),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await publishMainHomepage(new Request(
      'http://localhost:4000/api/homepage-featured-content/publish',
      { method: 'POST' },
    ) as never)
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.message).toContain('at least one block')
    expect(payload.updateGlobal).not.toHaveBeenCalled()
  })

  it('refuses to publish an empty city homepage', async () => {
    vi.mocked(authenticateRequest).mockResolvedValue({
      user: { id: 1, role: 'editor' },
      error: null,
      status: 200,
    } as never)
    const payload = {
      findByID: vi.fn().mockResolvedValue({
        id: 20,
        isEnabled: true,
        location: 10,
        draftPageBlocks: [],
        publishedPageBlocks: [{ blockType: 'newsletter-signup' }],
      }),
      update: vi.fn(),
    }
    vi.mocked(getPayload).mockResolvedValue(payload as never)

    const response = await publishLocationHomepage(
      new Request('http://localhost:4000/api/location-homepages/20/publish', {
        method: 'POST',
      }) as never,
      { params: Promise.resolve({ id: '20' }) },
    )
    const data = await response.json()

    expect(response.status).toBe(400)
    expect(data.message).toContain('turn the homepage off')
    expect(payload.update).not.toHaveBeenCalled()
  })
})
