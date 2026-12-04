import type { Metadata } from 'next'

import { InstagramLinksPage } from '@/features/instagram-links/InstagramLinksPage'
import { fetchInstagramLinks } from '@/features/instagram-links/fetchInstagramLinks'

// The Instagram bio link. A list of links, not content of its own: kept out of
// Google's index, but its links are followed.
export const metadata: Metadata = {
  title: 'From Instagram — Questurian',
  description: 'The full guide behind every Questurian reel, newest first.',
  alternates: { canonical: '/ig' },
  robots: { index: false, follow: true },
}

export default async function IgPage() {
  return <InstagramLinksPage items={await fetchInstagramLinks()} />
}
