export const INSTAGRAM_LINKS_SLUG = 'instagram-links'
export const INSTAGRAM_LINKS_PAGE = 'ig'
export const INSTAGRAM_LINKS_PATH = '/ig'
export const INSTAGRAM_LINKS_MAX = 300

export const INSTAGRAM_LINK_COLLECTIONS = [
  'articles',
  'single-type-listicles',
  'listicle-itineraries',
] as const

export type InstagramLinkCollection = (typeof INSTAGRAM_LINK_COLLECTIONS)[number]
