import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { resend, FROM_EMAIL } from '@/lib/resend'
import { ClaimApprovedEmail, getClaimApprovedSubject } from '@/lib/emails/claim-approved'
import { render } from '@react-email/render'
import type { Database } from '@/types/database'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: claimId } = await params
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
      truck_id: string
      claimant_name: string
      claimant_email: string
      status: string
      truck: { id: string; name: string } | null
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: claim, error: claimError } = await (adminSupabase as any)
      .from('truck_claim_requests')
      .select('*, truck:trucks(id, name)')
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

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://graze-avl.com'

    // Check if user already has an account
    const { data: existingUsers } = await adminSupabase.auth.admin.listUsers()
    const userExists = existingUsers?.users?.some(
      (u) => u.email?.toLowerCase() === claim.claimant_email.toLowerCase()
    )

    // Generate appropriate link type:
    // - Existing user: magic link (just logs them in)
    // - New user: invite link (creates account + set password)
    const linkType = userExists ? 'magiclink' : 'invite'
    console.log(`User ${userExists ? 'exists' : 'does not exist'}, using ${linkType}`)

    const { data: linkData, error: linkError } = await adminSupabase.auth.admin.generateLink({
      type: linkType,
      email: claim.claimant_email,
      options: {
        redirectTo: `${appUrl}/auth/callback?claim_id=${claimId}&truck_id=${claim.truck_id}`,
        data: {
          role: 'truck_owner',
          display_name: claim.claimant_name,
          claim_id: claimId,
          truck_id: claim.truck_id,
        },
      },
    })

    if (linkError) {
      console.error('Error generating link:', linkError)
      return NextResponse.json(
        { error: 'Failed to generate login link' },
        { status: 500 }
      )
    }

    // The link data contains the hashed token, we need to construct the full URL
    console.log('Link data properties:', JSON.stringify(linkData.properties))
    const authLink = linkData.properties.hashed_token
      ? `${appUrl}/auth/callback?token_hash=${linkData.properties.hashed_token}&type=${linkType}&claim_id=${claimId}&truck_id=${claim.truck_id}`
      : linkData.properties.action_link
    console.log('Generated auth link:', authLink)

    // Update claim status
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: updateError } = await (adminSupabase as any)
      .from('truck_claim_requests')
      .update({
        status: 'approved',
        reviewed_at: new Date().toISOString(),
        reviewed_by: user.id,
      })
      .eq('id', claimId)

    if (updateError) {
      console.error('Error updating claim:', updateError)
      return NextResponse.json(
        { error: 'Failed to update claim status' },
        { status: 500 }
      )
    }

    // Send approval email
    let emailSent = false
    let emailError: string | null = null
    try {
      console.log('Attempting to send approval email to:', claim.claimant_email)

      // Render React component to HTML
      console.log('Rendering email with authLink:', authLink)
      const emailHtml = await render(ClaimApprovedEmail({
        claimantName: claim.claimant_name,
        truckName: claim.truck?.name || 'your truck',
        magicLink: authLink || '',
      }))
      console.log('Email HTML contains href:', emailHtml.includes('href='))
      console.log('Email HTML snippet:', emailHtml.substring(0, 500))

      const emailResult = await resend.emails.send({
        from: FROM_EMAIL,
        to: claim.claimant_email,
        subject: getClaimApprovedSubject(),
        html: emailHtml,
      })
      console.log('Resend response:', JSON.stringify(emailResult))
      emailSent = !emailResult.error && emailResult.data !== null
      if (emailResult.error) {
        emailError = JSON.stringify(emailResult.error)
        console.error('Resend error:', emailResult.error)
      } else if (!emailResult.data) {
        emailError = 'No data returned from Resend - API key may not be configured'
        console.error('Resend returned no data - likely missing API key')
      } else {
        console.log('Email sent successfully, id:', emailResult.data.id)
      }
    } catch (err) {
      emailError = err instanceof Error ? err.message : 'Unknown error'
      console.error('Error sending approval email:', err)
    }

    // Return detailed status so admin knows what happened
    return NextResponse.json({
      success: true,
      emailSent,
      emailError,
      // Include auth link so admin can manually send if email failed
      inviteLink: !emailSent ? authLink : undefined,
    })
  } catch (error) {
    console.error('Approve claim error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
