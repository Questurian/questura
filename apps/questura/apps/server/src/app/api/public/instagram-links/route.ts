import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'

import { publicInstagramLinks } from '@/features/instagram-links'
import config from '@/payload.config'
import { publicRead } from '@/shared/http/public-read'

// GET /api/public/instagram-links - the /ig page's cards, newest first.
export async function GET(req: NextRequest) {
  const payload = await getPayload({ config })
  return publicRead({ req, scope: 'articleIndex', payload }, async () =>
    NextResponse.json({ items: await publicInstagramLinks(payload) }),
  )
}
