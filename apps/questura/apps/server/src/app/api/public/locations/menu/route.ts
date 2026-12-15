import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'

import { locationKeysShownOnHubs, readAllPages } from '@/features/articles/public/sitemap-reads'
import { getPublishedPageBlocks } from '@/features/homepage-featured-content/location-homepages/lib/persistence'
import type { LocationHomepageDoc } from '@/features/homepage-featured-content/resolve-page-blocks/types/resolve-page-blocks.types'
import {
  buildPublicLocationMenu,
  type LocationMenuLocationDoc,
} from '@/features/location/public/menu'
import config from '@/payload.config'
import { publicRead } from '@/shared/http/public-read'
import { DEFAULT_LANG } from '@/shared/i18n/languageField'
import { getCorsHeaders, handleCorsOptions } from '@/shared/utils/cors'

export const dynamic = 'force-dynamic'

function contentLocationKeys(docs: Iterable<unknown>): string[] {
  const keys: string[] = []
  for (const doc of docs) {
    const location = (doc as { location?: unknown }).location
    if (typeof location === 'string' && location) keys.push(location)
  }
  return keys
}

// GET /api/public/locations/menu
// Country and city links for the nav. A place with no published guide and no
// homepage blocks is left out until it has something to show.
export async function GET(req: NextRequest) {
  const headers = getCorsHeaders(req)

  try {
    const payload = await getPayload({ config })

    // Rate limit, admission, counting and cache headers: shared/http/public-read.ts.
    return await publicRead({ req, scope: 'navigation', payload }, async () => {
      const find = payload.find.bind(payload) as unknown as Parameters<typeof readAllPages>[0]
      const published = { and: [{ status: { equals: 'published' } }, { language: { equals: DEFAULT_LANG } }] }
      const [countries, cities, articles, maps, itineraries, homepages] = await Promise.all([
        payload.find({
          collection: 'locations',
          where: { level: { equals: 'country' } },
          limit: 500,
          depth: 0,
          overrideAccess: true,
        }),
        payload.find({
          collection: 'locations',
          where: { level: { equals: 'city' } },
          limit: 2000,
          depth: 0,
          overrideAccess: true,
        }),
        readAllPages(find, { collection: 'articles', where: published, select: { location: true } }),
        readAllPages(find, { collection: 'single-type-listicles', where: published, select: { location: true } }),
        readAllPages(find, { collection: 'listicle-itineraries', where: published, select: { location: true } }),
        readAllPages(find, {
          collection: 'location-homepages',
          where: { isEnabled: { equals: true } },
          select: { location: true, publishedPageBlocks: true, pageBlocks: true },
        }),
      ])

      const shown = locationKeysShownOnHubs(
        [...contentLocationKeys(articles), ...contentLocationKeys(maps), ...contentLocationKeys(itineraries)],
        [...countries.docs, ...cities.docs] as Array<{ id?: unknown; locationKey?: unknown }>,
        homepages,
        (doc) => getPublishedPageBlocks(doc as unknown as LocationHomepageDoc),
      )

      return NextResponse.json(
        buildPublicLocationMenu(
          countries.docs as LocationMenuLocationDoc[],
          cities.docs as LocationMenuLocationDoc[],
          shown,
        ),
        { headers },
      )
    })
  } catch (error) {
    const message =
      error instanceof Error && error.message ? error.message : 'Failed to load location menu.'
    return NextResponse.json({ message }, { status: 500, headers })
  }
}

export function OPTIONS(req: NextRequest) {
  return handleCorsOptions(req)
}
