import { curatedBlockRegistry } from '../../block-registry'
import {
  getDraftPageBlocks,
  getLocationHomepagePayload,
  getPublishedPageBlocks,
  loadLocationHomepage,
} from '../../location-homepages/lib/persistence'
import { getBlockPublishBlockers } from '../../location-homepages/lib/publish-status'
import {
  resolveLocationGridScope,
  resolvePageBlocks,
  type RawBlock,
} from '../../resolve-page-blocks/service'
import type { LocationHomepageBlocksOperationResult } from '../types'

/** The weekly picks block: an Article Grid holding six cards. */
export const PICKS_BLOCK_TYPE = 'article-grid'
export const PICKS_SLOT_COUNT = 6

/** `slot` (1-based) names the card that was refused, so a caller can swap that one page out. */
type ErrorBody = { message: string; slot?: number }
type PicksBody = { blockId: string; items: unknown[]; updatedAt: string | null }

function parsePicksBody(
  body: unknown,
): { ok: true; blockId: string | null; items: unknown[] } | { ok: false; message: string } {
  if (!body || typeof body !== 'object') return { ok: false, message: 'Send { items }.' }
  const record = body as Record<string, unknown>
  const blockId =
    typeof record.blockId === 'string' && record.blockId.trim() ? record.blockId.trim() : null
  if (!Array.isArray(record.items) || record.items.length !== PICKS_SLOT_COUNT) {
    return { ok: false, message: `items must hold exactly ${PICKS_SLOT_COUNT} entries.` }
  }
  return { ok: true, blockId, items: record.items }
}

function isPicksBlock(block: RawBlock): boolean {
  return block.blockType === PICKS_BLOCK_TYPE && Number(block.slotCount) === PICKS_SLOT_COUNT
}

function sourceKey(block: RawBlock): string {
  return String((block as Record<string, unknown>).sourceBlockKey ?? '')
}

/**
 * Swap the six cards of a live picks block, in the draft and the published copy
 * at once, and touch nothing else on the page.
 *
 * The studio's weekly job picks the pages (close to Google's page one, or new);
 * this is the one write it makes. It never publishes the rest of the draft, so
 * an editor's unpublished changes elsewhere on the page stay unpublished. The
 * block must already be live: the editor places it once, the job only refills it.
 * Without a blockId, the page's one live six-card Article Grid is used.
 * Items are validated as published, image-ready pages (drafts are refused).
 */
export async function setLocationHomepagePicks(
  id: string,
  body: unknown,
): Promise<LocationHomepageBlocksOperationResult<PicksBody | ErrorBody>> {
  const parsed = parsePicksBody(body)
  if (!parsed.ok) return { status: 400, body: { message: parsed.message } }

  const payload = await getLocationHomepagePayload()
  const doc = await loadLocationHomepage(payload, id, 0)
  const draftBlocks = getDraftPageBlocks(doc)
  const publishedBlocks = getPublishedPageBlocks(doc)

  // Without a blockId, the page's one live six-card Article Grid is the picks block.
  let blockId = parsed.blockId
  if (!blockId) {
    const live = draftBlocks.filter(
      (block) =>
        isPicksBlock(block) && publishedBlocks.some((row) => sourceKey(row) === String(block.id)),
    )
    if (live.length !== 1) {
      return {
        status: 409,
        body: {
          message:
            live.length === 0
              ? `This page has no live ${PICKS_SLOT_COUNT}-card Article Grid to hold picks.`
              : `This page has ${live.length} live ${PICKS_SLOT_COUNT}-card Article Grids: send blockId.`,
        },
      }
    }
    blockId = String(live[0].id)
  }

  const draftIndex = draftBlocks.findIndex((block) => String(block.id) === blockId)
  const publishedIndex = publishedBlocks.findIndex((block) => sourceKey(block) === blockId)
  if (draftIndex === -1) {
    return { status: 404, body: { message: `Block ${blockId} not found in this homepage.` } }
  }
  if (publishedIndex === -1) {
    return { status: 409, body: { message: `Block ${blockId} is not live yet: publish the page once first.` } }
  }

  const draftBlock = draftBlocks[draftIndex]
  const publishedBlock = publishedBlocks[publishedIndex]
  if (!isPicksBlock(draftBlock) || !isPicksBlock(publishedBlock)) {
    return {
      status: 400,
      body: { message: `Only a ${PICKS_SLOT_COUNT}-card ${PICKS_BLOCK_TYPE} block can hold picks.` },
    }
  }

  const behavior = curatedBlockRegistry.get(PICKS_BLOCK_TYPE)?.behavior
  if (!behavior?.buildStoredItems) {
    return { status: 500, body: { message: 'Article Grid cannot store items.' } }
  }

  const locationGridScope = await resolveLocationGridScope(payload, doc.location)
  let storedItems: unknown[]
  try {
    storedItems = await behavior.buildStoredItems(parsed.items, {
      payload,
      slotCount: PICKS_SLOT_COUNT,
      allowDrafts: false,
      locationGridScope,
      block: draftBlock,
    })
  } catch (error) {
    return { status: 400, body: { message: error instanceof Error ? error.message : 'Invalid picks.' } }
  }

  // The same check publishing runs: every card published, with its card photo ready.
  // This write goes live at once, so nothing the publish button would refuse gets through.
  const [resolved] = await resolvePageBlocks(
    payload,
    [{ ...draftBlock, items: storedItems }],
    locationGridScope,
  )
  const blockers = getBlockPublishBlockers(resolved, draftIndex)
  if (blockers.length > 0) {
    const slot = Number(/slot (\d+)/.exec(blockers[0])?.[1])
    return {
      status: 400,
      body: { message: blockers[0], ...(Number.isInteger(slot) ? { slot } : {}) },
    }
  }

  const nextDraft: RawBlock[] = [...draftBlocks]
  nextDraft[draftIndex] = { ...draftBlock, items: storedItems }
  const nextPublished: RawBlock[] = [...publishedBlocks]
  nextPublished[publishedIndex] = { ...publishedBlock, items: storedItems }

  const updated = (await payload.update({
    collection: 'location-homepages',
    id,
    data: { draftPageBlocks: nextDraft, publishedPageBlocks: nextPublished } as never,
    depth: 0,
    overrideAccess: true,
  })) as unknown as { updatedAt?: string }

  return {
    status: 200,
    body: { blockId, items: storedItems, updatedAt: updated.updatedAt ?? null },
  }
}
