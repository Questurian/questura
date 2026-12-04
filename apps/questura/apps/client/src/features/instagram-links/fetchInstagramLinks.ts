import { config } from '@/lib/config'
import { publicCacheTags, publicFetchOptions } from '@/lib/cache/public-cache'
import { fetchPublic } from '@/lib/cache/fetchPublic'
import { readPublicResponse } from '@/lib/cache/readPublicResponse'

export type InstagramLinkKind = 'articles' | 'maps' | 'itineraries'

export type InstagramLinkCard = {
  id: number | string
  kind: InstagramLinkKind
  title: string
  excerpt: string | null
  href: string
  thumbnail: { url: string; alt: string | null } | null
}

/** Same cache tag the server's save hook clears (section-page:ig). */
export async function fetchInstagramLinks(): Promise<InstagramLinkCard[]> {
  const res = await fetchPublic(
    `${config.backendUrl}/api/public/instagram-links`,
    publicFetchOptions([publicCacheTags.sectionPage('ig')]),
  )
  const body = await readPublicResponse<{ items?: InstagramLinkCard[] }>(res, 'Instagram links')
  return Array.isArray(body?.items) ? body.items : []
}
