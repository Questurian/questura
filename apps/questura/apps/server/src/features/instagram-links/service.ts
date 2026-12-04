import type { Payload } from 'payload'

import { INDEX_ITEM_DEPTH, INDEX_ITEM_SELECT, serializeIndexItem, type IndexItem } from '@/features/articles/public/indexItem'
import type { ArticleTypeKey } from '@/features/articles/public/scope'

import {
  INSTAGRAM_LINK_COLLECTIONS,
  INSTAGRAM_LINKS_MAX,
  INSTAGRAM_LINKS_SLUG,
  type InstagramLinkCollection,
} from './constants'

/** One stored line: which page, and the reel that points at it. */
export type InstagramLink = {
  relationTo: InstagramLinkCollection
  value: number
  reelUrl: string | null
}

export type PublicInstagramLink = IndexItem & { kind: ArticleTypeKey }

const TYPE_OF: Record<InstagramLinkCollection, ArticleTypeKey> = {
  articles: 'articles',
  'single-type-listicles': 'maps',
  'listicle-itineraries': 'itineraries',
}

function isCollection(value: unknown): value is InstagramLinkCollection {
  return typeof value === 'string' && (INSTAGRAM_LINK_COLLECTIONS as readonly string[]).includes(value)
}

function idOf(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) return value
  if (typeof value === 'object' && value !== null && 'id' in value) return idOf((value as { id: unknown }).id)
  return null
}

function reelUrlOf(value: unknown): string | null {
  if (typeof value !== 'string' || !value.trim()) return null
  const url = value.trim()
  return /^https:\/\/(www\.)?instagram\.com\//.test(url) ? url : null
}

/**
 * Body of PUT /api/instagram-links: `{ links: [{ relationTo, value, reelUrl? }] }`,
 * newest first. The whole list is replaced. A reel URL that is not an
 * instagram.com link is refused rather than dropped, so a typo is seen.
 */
export function parseInstagramLinks(body: unknown): { links: InstagramLink[] } | { error: string } {
  const raw = (body as { links?: unknown } | null)?.links
  if (!Array.isArray(raw)) return { error: 'links must be an array' }
  if (raw.length > INSTAGRAM_LINKS_MAX) return { error: `at most ${INSTAGRAM_LINKS_MAX} links` }

  const links: InstagramLink[] = []
  for (const [index, entry] of raw.entries()) {
    const item = entry as { relationTo?: unknown; value?: unknown; reelUrl?: unknown } | null
    if (!isCollection(item?.relationTo)) {
      return { error: `links[${index}].relationTo must be one of ${INSTAGRAM_LINK_COLLECTIONS.join(', ')}` }
    }
    const value = idOf(item?.value)
    if (value === null) return { error: `links[${index}].value must be a page id` }
    const hasReel = typeof item?.reelUrl === 'string' && item.reelUrl.trim() !== ''
    const reelUrl = reelUrlOf(item?.reelUrl)
    if (hasReel && !reelUrl) return { error: `links[${index}].reelUrl must be an instagram.com link` }
    links.push({ relationTo: item.relationTo, value, reelUrl })
  }
  return { links }
}

type StoredRow = { page?: { relationTo?: unknown; value?: unknown } | null; reelUrl?: unknown }

export function storedLinks(doc: unknown): InstagramLink[] {
  const rows = (doc as { links?: StoredRow[] | null } | null)?.links ?? []
  const links: InstagramLink[] = []
  for (const row of rows) {
    const value = idOf(row.page?.value)
    if (!isCollection(row.page?.relationTo) || value === null) continue
    links.push({ relationTo: row.page.relationTo, value, reelUrl: reelUrlOf(row.reelUrl) })
  }
  return links
}

export async function readInstagramLinks(payload: Payload): Promise<InstagramLink[]> {
  const doc = await payload.findGlobal({ slug: INSTAGRAM_LINKS_SLUG, depth: 0, overrideAccess: true })
  return storedLinks(doc)
}

/** Every linked page must exist; drafts are allowed (they show once published). */
export async function saveInstagramLinks(
  payload: Payload,
  links: InstagramLink[],
): Promise<{ ok: true } | { error: string }> {
  for (const collection of INSTAGRAM_LINK_COLLECTIONS) {
    const ids = [...new Set(links.filter((link) => link.relationTo === collection).map((link) => link.value))]
    if (ids.length === 0) continue
    const found = await payload.find({
      collection,
      where: { id: { in: ids } },
      limit: ids.length,
      depth: 0,
      select: {},
      overrideAccess: true,
    })
    const present = new Set(found.docs.map((doc) => Number(doc.id)))
    const missing = ids.filter((id) => !present.has(id))
    if (missing.length > 0) return { error: `${collection} ${missing.join(', ')} not found` }
  }

  await payload.updateGlobal({
    slug: INSTAGRAM_LINKS_SLUG,
    data: {
      links: links.map((link) => ({
        page: { relationTo: link.relationTo, value: link.value },
        reelUrl: link.reelUrl,
      })),
    },
    overrideAccess: true,
  })
  return { ok: true }
}

/**
 * What the /ig page draws: the stored order, published pages only, each as
 * the same card data the article lists use. A page listed twice shows once.
 */
export async function publicInstagramLinks(payload: Payload): Promise<PublicInstagramLink[]> {
  const links = await readInstagramLinks(payload)
  const cards = new Map<string, PublicInstagramLink>()

  for (const collection of INSTAGRAM_LINK_COLLECTIONS) {
    const ids = [...new Set(links.filter((link) => link.relationTo === collection).map((link) => link.value))]
    if (ids.length === 0) continue
    const found = await payload.find({
      collection,
      where: { and: [{ id: { in: ids } }, { status: { equals: 'published' } }] },
      limit: ids.length,
      depth: INDEX_ITEM_DEPTH,
      select: INDEX_ITEM_SELECT,
      overrideAccess: true,
    })
    const kind = TYPE_OF[collection]
    for (const doc of found.docs) {
      cards.set(`${collection}:${doc.id}`, { ...serializeIndexItem(doc, kind), kind })
    }
  }

  const seen = new Set<string>()
  const ordered: PublicInstagramLink[] = []
  for (const link of links) {
    const key = `${link.relationTo}:${link.value}`
    const card = cards.get(key)
    if (!card || seen.has(key)) continue
    seen.add(key)
    ordered.push(card)
  }
  return ordered
}
