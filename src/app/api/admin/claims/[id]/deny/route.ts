import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { resend, FROM_EMAIL } from '@/lib/resend'
import { ClaimDeniedEmail, getClaimDeniedSubject } from '@/lib/emails/claim-denied'
import type { Database } from '@/types/database'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: claimId } = await params
    const body = await request.json()
    const { adminNote } = body

    const serverSupabase = await createClient()

    // Check if user is admin
    const { data: { user } } = await serverSupabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await serverSupabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single<{ is_admin: boolean }>()

    if (!profile || !profile.is_admin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const adminSupabase = createAdminClient()

    // Get the claim
    type ClaimWithTruck = {
      id: string
      claimant_name: string
      claimant_email: string
      status: string
      truck: { name: string } | null
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: claim, error: claimError } = await (adminSupabase as any)
      .from('truck_claim_requests')
      .select('*, truck:trucks(name)')
      .eq('id', claimId)
      .single() as { data: ClaimWithTruck | null; error: Error | null }

    if (claimError || !claim) {
      return NextResponse.json({ error: 'Claim not found' }, { status: 404 })
    }

    if (claim.status !== 'pending') {
      return NextResponse.json(
        { error: 'Claim has already been processed' },
        { status: 400 }
      )
    }

    // Update claim status - only if still pending (prevents race condition)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: updatedClaim, error: updateError } = await (adminSupabase as any)
      .from('truck_claim_requests')
      .update({
        status: 'denied',
        admin_note: adminNote || null,
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
      })
      .eq('id', claimId)
      .eq('status', 'pending')
      .select()
      .single()

    if (updateError || !updatedClaim) {
      return NextResponse.json(
        { error: 'Claim has already been processed' },
        { status: 400 }
      )
    }

    // Send denial email
    try {
      await resend.emails.send({
        from: FROM_EMAIL,
        to: claim.claimant_email,
        subject: getClaimDeniedSubject(claim.truck?.name || 'this truck'),
        react: ClaimDeniedEmail({
          claimantName: claim.claimant_name,
          truckName: claim.truck?.name || 'this truck',
          adminNote,
        }),
      })
    } catch (emailError) {
      console.error('Error sending denial email:', emailError)
      // Don't fail the request if email fails
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Deny claim error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
