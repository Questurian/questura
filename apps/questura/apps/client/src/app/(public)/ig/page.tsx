import type { Metadata } from 'next'

import { InstagramLinksPage } from '@/features/instagram-links/InstagramLinksPage'
import { fetchInstagramLinks } from '@/features/instagram-links/fetchInstagramLinks'

// The Instagram bio link (the page never says so). A list of links, not
// content of its own: kept out of Google's index, but its links are followed.
export const metadata: Metadata = {
  title: 'Latest from Lima — Questurian',
  description: 'The newest Questurian guides, map guides and itineraries for Lima, Peru.',
  alternates: { canonical: '/ig' },
  robots: { index: false, follow: true },
}

export default async function IgPage() {
  return <InstagramLinksPage items={await fetchInstagramLinks()} />
}
