import { NextRequest, NextResponse } from 'next/server'
import { getPayload } from 'payload'

import {
  authenticateRequest,
  getCorsHeaders,
  handleCorsOptions,
} from '@/features/auth/lib/auth-middleware'
import { parseInstagramLinks, readInstagramLinks, saveInstagramLinks } from '@/features/instagram-links'
import config from '@/payload.config'
import { getErrorMessage } from '@/shared/utils/api-response'

async function authorize(req: NextRequest) {
  return authenticateRequest(req, {
    requireAuth: true,
    allowedRoles: ['admin', 'editor'],
    serviceAccountCapability: 'instagram-links:write',
  })
}

// GET /api/instagram-links - the stored list, newest first, drafts included.
export async function GET(req: NextRequest) {
  const headers = getCorsHeaders(req)
  const auth = await authorize(req)
  if (auth.error) return NextResponse.json({ message: auth.error }, { status: auth.status, headers })

  const payload = await getPayload({ config })
  return NextResponse.json({ links: await readInstagramLinks(payload) }, { headers })
}

// PUT /api/instagram-links - replace the whole list (the /ig page, newest
// first). Used by the studio's `pnpm ig:add`.
export async function PUT(req: NextRequest) {
  const headers = getCorsHeaders(req)
  try {
    const auth = await authorize(req)
    if (auth.error) return NextResponse.json({ message: auth.error }, { status: auth.status, headers })

    const parsed = parseInstagramLinks(await req.json().catch(() => null))
    if ('error' in parsed) return NextResponse.json({ message: parsed.error }, { status: 400, headers })

    const payload = await getPayload({ config })
    const saved = await saveInstagramLinks(payload, parsed.links)
    if ('error' in saved) return NextResponse.json({ message: saved.error }, { status: 400, headers })

    return NextResponse.json({ links: parsed.links }, { headers })
  } catch (error) {
    return NextResponse.json(
      { message: getErrorMessage(error, 'Failed to update Instagram links.') },
      { status: 400, headers },
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return handleCorsOptions(req)
}
