import type { Metadata } from 'next'

/**
 * The site's own link preview (1200×630): the card a chat app or social
 * network draws when someone pastes questurian.com. Same family as the Join
 * card (warm ground, blue kicker, serif headline), with the wordmark as a
 * masthead and the Miraflores cliffs from the Lima guide. It names no city
 * (owner, 2026-11-21: the homepage card is the site's, not Lima's).
 *
 * Source: design-assets/share/questurian-share.html, screenshotted at
 * 1200×630. A new picture gets a new file name: chat apps cache a preview by
 * its image URL.
 *
 * Fallback for the homepage, city pages, country pages, article lists, and
 * section pages that have no picture of their own. A guide, a section page
 * with a teaser photo, and /join keep theirs. The root layout does not set
 * it: account and auth pages should not inherit a travel card.
 *
 * Relative: the root layout's `metadataBase` makes it absolute.
 */
export const SITE_SHARE_IMAGE = {
  url: '/images/share/questurian-share-1200x630.jpg',
  width: 1200,
  height: 630,
  alt: 'Questurian travel guides: the places worth going.',
}

type ShareImage = {
  url: string
  width?: number
  height?: number
  alt?: string
}

/** Adds the share image without dropping a title or description already set. */
export function withShareImage(metadata: Metadata, image: ShareImage = SITE_SHARE_IMAGE): Metadata {
  const twitter = metadata.twitter
  return {
    ...metadata,
    openGraph: { ...metadata.openGraph, images: [image] },
    twitter: {
      ...(twitter && typeof twitter === 'object' ? twitter : {}),
      card: 'summary_large_image',
      images: [image],
    },
  }
}
