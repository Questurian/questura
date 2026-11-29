import { NextRequest, NextResponse } from 'next/server'

import {
  authenticateRequest,
  getCorsHeaders,
  handleCorsOptions,
} from '@/features/auth/lib/auth-middleware'
import { setLocationHomepagePicks } from '@/features/homepage-featured-content'
import { getErrorMessage } from '@/shared/utils/api-response'

type RouteContext = { params: Promise<{ id: string }> }

// PUT /api/location-homepages/[id]/picks - refill a live six-card picks block
// (draft and published copy together). Used by the studio's weekly picks job.
export async function PUT(req: NextRequest, { params }: RouteContext) {
  const headers = getCorsHeaders(req)

  try {
    const authResult = await authenticateRequest(req, {
      requireAuth: true,
      allowedRoles: ['admin', 'editor'],
      serviceAccountCapability: 'location-homepages:picks',
    })

    if (authResult.error) {
      return NextResponse.json({ message: authResult.error }, { status: authResult.status, headers })
    }

    const body = await req.json().catch(() => null)
    const { id } = await params
    const result = await setLocationHomepagePicks(id, body)

    return NextResponse.json(result.body, { status: result.status, headers })
  } catch (error) {
    return NextResponse.json(
      { message: getErrorMessage(error, 'Failed to update picks.') },
      { status: 400, headers },
    )
  }
}

export async function OPTIONS(req: NextRequest) {
  return handleCorsOptions(req)
}
