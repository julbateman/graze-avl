import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { resend, FROM_EMAIL } from '@/lib/resend'
import { VerificationEmail } from '@/emails/verification-email'
import { render } from '@react-email/render'
import crypto from 'crypto'

export async function POST() {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user needs verification (truck_owner or venue)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adminSupabase = createAdminClient() as any

    const { data: profile } = await adminSupabase
      .from('profiles')
      .select('role, email_verified')
      .eq('id', user.id)
      .single()

    if (!profile) {
      return NextResponse.json({ error: 'Profile not found' }, { status: 404 })
    }

    if (profile.role === 'customer') {
      return NextResponse.json({ error: 'Customers do not need verification' }, { status: 400 })
    }

    if (profile.email_verified) {
      return NextResponse.json({ error: 'Already verified' }, { status: 400 })
    }

    // Generate verification token
    const token = crypto.randomBytes(32).toString('hex')
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours

    // Store token in user metadata
    const { error: updateError } = await adminSupabase.auth.admin.updateUserById(
      user.id,
      {
        user_metadata: {
          ...user.user_metadata,
          verification_token: token,
          verification_expires: expiresAt.toISOString(),
        },
      }
    )

    if (updateError) {
      console.error('Error storing verification token:', updateError)
      return NextResponse.json({ error: 'Failed to generate verification' }, { status: 500 })
    }

    // Build verification URL - hardcoded for now to debug
    const verificationUrl = `https://www.graze-avl.com/auth/verify?token=${token}`

    console.log('[SendVerification] Full verification URL:', verificationUrl)

    // Render email to HTML
    const emailHtml = await render(VerificationEmail({ verificationUrl }))

    // Debug: check if the URL is in the HTML correctly
    console.log('[SendVerification] Email contains /auth/verify:', emailHtml.includes('/auth/verify'))
    console.log('[SendVerification] Email contains full URL:', emailHtml.includes(verificationUrl))

    // Log a snippet around the href
    const hrefIndex = emailHtml.indexOf('href="https')
    if (hrefIndex > -1) {
      console.log('[SendVerification] First href snippet:', emailHtml.substring(hrefIndex, hrefIndex + 150))
    }

    // Send email via Resend
    const { error: emailError } = await resend.emails.send({
      from: FROM_EMAIL,
      to: user.email!,
      subject: 'Verify your Graze AVL account',
      html: emailHtml,
    })

    if (emailError) {
      console.error('Error sending verification email:', emailError)
      return NextResponse.json({ error: 'Failed to send email' }, { status: 500 })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Send verification error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
