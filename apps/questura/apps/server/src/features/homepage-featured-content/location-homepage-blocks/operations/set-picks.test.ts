import { beforeEach, describe, expect, it, vi } from 'vitest'

const state = vi.hoisted(() => ({
  doc: null as Record<string, unknown> | null,
  update: vi.fn(),
  buildStoredItems: vi.fn(async (items: unknown[]) => items),
}))

vi.mock('../../location-homepages/lib/persistence', () => ({
  getLocationHomepagePayload: async () => ({ update: state.update }),
  loadLocationHomepage: async () => state.doc,
  getDraftPageBlocks: (doc: { draftPageBlocks?: unknown[] }) => doc.draftPageBlocks ?? [],
  getPublishedPageBlocks: (doc: { publishedPageBlocks?: unknown[] }) => doc.publishedPageBlocks ?? [],
}))

vi.mock('../../resolve-page-blocks/service', () => ({
  resolveLocationGridScope: async () => null,
  resolvePageBlocks: async (_payload: unknown, blocks: unknown[]) => blocks,
}))

vi.mock('../../location-homepages/lib/publish-status', () => ({
  getBlockPublishBlockers: (block: { items: { value: number }[] }, index: number) =>
    block.items.some((item) => item.value === 404)
      ? [`Block ${index + 1}, slot 4 (No photo) is missing a ready image placement.`]
      : [],
}))

vi.mock('../../block-registry', () => ({
  curatedBlockRegistry: {
    get: () => ({ behavior: { buildStoredItems: state.buildStoredItems } }),
  },
}))

import { setLocationHomepagePicks } from './set-picks'

const sixItems = [1, 2, 3, 4, 5, 6].map((value) => ({ relationTo: 'articles', value }))
const oldItems = [9, 9, 9, 9, 9, 9].map((value) => ({ relationTo: 'articles', value }))

function homepage() {
  return {
    id: 7,
    location: 12,
    draftPageBlocks: [
      { id: 'hdr', blockType: 'destination-header', slotCount: 0, items: [] },
      { id: 'picks', blockType: 'article-grid', slotCount: 6, sectionHeading: 'Lima picks', items: oldItems },
      { id: 'grid4', blockType: 'article-grid', slotCount: 4, sectionHeading: 'Unpublished edit', items: [] },
    ],
    publishedPageBlocks: [
      { id: 'p1', sourceBlockKey: 'hdr', blockType: 'destination-header', slotCount: 0, items: [] },
      { id: 'p2', sourceBlockKey: 'picks', blockType: 'article-grid', slotCount: 6, sectionHeading: 'Lima picks', items: oldItems },
    ],
  }
}

describe('setLocationHomepagePicks', () => {
  beforeEach(() => {
    state.doc = homepage()
    state.update.mockReset()
    state.update.mockResolvedValue({ updatedAt: '2026-11-30T14:00:00.000Z' })
    state.buildStoredItems.mockClear()
  })

  it('refills the one live six-card grid in the draft and the published copy only', async () => {
    const result = await setLocationHomepagePicks('7', { items: sixItems })

    expect(result.status).toBe(200)
    expect(state.buildStoredItems).toHaveBeenCalledWith(
      sixItems,
      expect.objectContaining({ slotCount: 6, allowDrafts: false }),
    )
    const data = state.update.mock.calls[0][0].data
    expect(data.draftPageBlocks[1].items).toEqual(sixItems)
    expect(data.publishedPageBlocks[1].items).toEqual(sixItems)
    // Everything else, the unpublished draft edit included, is left as it was.
    expect(data.draftPageBlocks[2]).toEqual(homepage().draftPageBlocks[2])
    expect(data.publishedPageBlocks).toHaveLength(2)
    expect(data.publishedPageBlocks[0]).toEqual(homepage().publishedPageBlocks[0])
    expect(Object.keys(data)).toEqual(['draftPageBlocks', 'publishedPageBlocks'])
  })

  it('refuses a page whose six-card grid is not live yet', async () => {
    state.doc = { ...homepage(), publishedPageBlocks: [] }
    const result = await setLocationHomepagePicks('7', { items: sixItems })
    expect(result.status).toBe(409)
    expect(state.update).not.toHaveBeenCalled()
  })

  it('refuses anything but six items', async () => {
    const result = await setLocationHomepagePicks('7', { items: sixItems.slice(0, 5) })
    expect(result.status).toBe(400)
    expect(state.update).not.toHaveBeenCalled()
  })

  it('refuses a named block that is not a six-card grid', async () => {
    const result = await setLocationHomepagePicks('7', { blockId: 'hdr', items: sixItems })
    expect(result.status).toBe(400)
    expect(state.update).not.toHaveBeenCalled()
  })

  it('refuses a card the publish check would refuse, naming its slot', async () => {
    const items = sixItems.map((item, i) => (i === 3 ? { ...item, value: 404 } : item))
    const result = await setLocationHomepagePicks('7', { items })
    expect(result.status).toBe(400)
    expect(result.body).toMatchObject({ slot: 4 })
    expect(state.update).not.toHaveBeenCalled()
  })

  it('passes on a refusal from item validation without writing', async () => {
    state.buildStoredItems.mockRejectedValueOnce(new Error('Article 3 is a draft.'))
    const result = await setLocationHomepagePicks('7', { items: sixItems })
    expect(result).toEqual({ status: 400, body: { message: 'Article 3 is a draft.' } })
    expect(state.update).not.toHaveBeenCalled()
  })
})
