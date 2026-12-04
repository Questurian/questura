import type { GlobalConfig } from 'payload'

import { staffUser } from '@/features/auth/lib/staff-user'
import { signedInRead } from '@/features/auth/lib/signed-in-read'
import { revalidateSectionPageAfterChange } from '@/features/public-revalidation/revalidate-client'

import { INSTAGRAM_LINK_COLLECTIONS, INSTAGRAM_LINKS_PAGE, INSTAGRAM_LINKS_PATH, INSTAGRAM_LINKS_SLUG } from './constants'

/**
 * The page the Instagram bio link opens (/ig): every reel's article, newest
 * first (owner, 2026-12-04). Each reel tells half the story and the article
 * holds the rest, so a reader who finds an old reel still finds its page.
 * The studio adds a line per reel (`pnpm ig:add` in questurian-studio).
 */
export const InstagramLinksGlobal: GlobalConfig = {
  slug: INSTAGRAM_LINKS_SLUG,
  label: 'Instagram links',
  admin: {
    group: 'Content',
    description: 'The /ig page: one line per reel, newest first. The bio link points there.',
  },
  access: {
    read: signedInRead,
    update: ({ req }) => {
      const role = staffUser(req.user)?.role
      return role === 'admin' || role === 'editor'
    },
  },
  hooks: {
    afterChange: [revalidateSectionPageAfterChange(INSTAGRAM_LINKS_PAGE, INSTAGRAM_LINKS_PATH)],
  },
  fields: [
    {
      name: 'links',
      type: 'array',
      admin: { description: 'Newest first. The page shows them in this order.' },
      fields: [
        {
          name: 'page',
          type: 'relationship',
          relationTo: [...INSTAGRAM_LINK_COLLECTIONS],
          required: true,
        },
        {
          name: 'reelUrl',
          type: 'text',
          required: false,
          admin: { description: 'The reel on Instagram (optional; kept for the studio).' },
        },
      ],
    },
  ],
}
