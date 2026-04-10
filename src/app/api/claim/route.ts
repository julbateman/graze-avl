import { NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { resend, FROM_EMAIL, ADMIN_EMAIL } from '@/lib/resend'
import { ClaimReceivedEmail, getClaimReceivedSubject } from '@/lib/emails/claim-received'
import { ClaimAdminNotifyEmail, getClaimAdminNotifySubject } from '@/lib/emails/claim-admin-notify'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { truckId, claimantName, claimantEmail, claimantPhone, message } = body

    // Validate required fields
    if (!truckId || !claimantName || !claimantEmail) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      )
    }

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(claimantEmail)) {
      return NextResponse.json(
        { error: 'Invalid email address' },
        { status: 400 }
      )
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const supabase = createAdminClient() as any

    // Check if truck exists and is unclaimed
    type TruckResult = { id: string; name: string; claimed: boolean }
    const { data: truck, error: truckError } = await supabase
      .from('trucks')
      .select('id, name, claimed')
      .eq('id', truckId)
      .single() as { data: TruckResult | null; error: Error | null }

    if (truckError || !truck) {
      return NextResponse.json(
        { error: 'Truck not found' },
        { status: 404 }
      )
    }

    if (truck.claimed) {
      return NextResponse.json(
        { error: 'This truck has already been claimed' },
        { status: 400 }
      )
    }

    // Check for existing pending claim
    const { data: existingClaim } = await supabase
      .from('truck_claim_requests')
      .select('id')
      .eq('truck_id', truckId)
      .eq('status', 'pending')
      .single()

    if (existingClaim) {
      return NextResponse.json(
        { error: 'A claim review is already in progress for this truck. Please check back soon.' },
        { status: 400 }
      )
    }

    // Create the claim request
    const { data: claimRequest, error: insertError } = await supabase
      .from('truck_claim_requests')
      .insert({
        truck_id: truckId,
        claimant_name: claimantName,
        claimant_email: claimantEmail,
        claimant_phone: claimantPhone || null,
        message: message || null,
        status: 'pending',
      })
      .select()
      .single()

    if (insertError) {
      console.error('Error creating claim request:', insertError)
      return NextResponse.json(
        { error: 'Failed to create claim request' },
        { status: 500 }
      )
    }

    // Send confirmation email to claimant
    try {
      await resend.emails.send({
        from: FROM_EMAIL,
        to: claimantEmail,
        subject: getClaimReceivedSubject(truck.name),
        react: ClaimReceivedEmail({
          claimantName,
          truckName: truck.name,
        }),
      })
    } catch (emailError) {
      console.error('Error sending claimant email:', emailError)
      // Don't fail the request if email fails
    }

    // Send notification email to admin
    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://graze-avl.com'
      await resend.emails.send({
        from: FROM_EMAIL,
        to: ADMIN_EMAIL,
        subject: getClaimAdminNotifySubject(truck.name, claimantName),
        react: ClaimAdminNotifyEmail({
          claimantName,
          claimantEmail,
          claimantPhone,
          truckName: truck.name,
          truckId: truck.id,
          message,
          adminUrl: `${appUrl}/admin/claims`,
        }),
      })
    } catch (emailError) {
      console.error('Error sending admin email:', emailError)
      // Don't fail the request if email fails
    }

    return NextResponse.json({
      success: true,
      claimId: claimRequest.id,
    })
  } catch (error) {
    console.error('Claim API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
