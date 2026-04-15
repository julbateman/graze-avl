import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const token = searchParams.get('token')

  console.log('[Verify] Starting verification with token:', token?.slice(0, 10) + '...')

  if (!token) {
    console.log('[Verify] No token provided')
    return NextResponse.redirect(`${origin}/auth/login?error=no_token`)
  }

  try {
    const supabase = await createClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError) {
      console.log('[Verify] Error getting user:', userError.message)
    }

    if (!user) {
      console.log('[Verify] User not logged in, redirecting to login')
      return NextResponse.redirect(`${origin}/auth/login?verify_token=${token}`)
    }

    console.log('[Verify] User found:', user.id, user.email)

    // Verify token matches
    const storedToken = user.user_metadata?.verification_token
    const expiresAt = user.user_metadata?.verification_expires

    console.log('[Verify] Stored token exists:', !!storedToken)
    console.log('[Verify] Token match:', storedToken === token)
    console.log('[Verify] Expires at:', expiresAt)

    if (!storedToken) {
      console.log('[Verify] No stored token in user metadata')
      return NextResponse.redirect(`${origin}/owner/dashboard?error=no_stored_token`)
    }

    if (storedToken !== token) {
      console.log('[Verify] Token mismatch')
      return NextResponse.redirect(`${origin}/owner/dashboard?error=token_mismatch`)
    }

    if (expiresAt && new Date(expiresAt) < new Date()) {
      console.log('[Verify] Token expired')
      return NextResponse.redirect(`${origin}/owner/dashboard?error=token_expired`)
    }

    // Mark profile as verified
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adminSupabase = createAdminClient() as any

    const { error: profileError, data: updateData } = await adminSupabase
      .from('profiles')
      .update({ email_verified: true })
      .eq('id', user.id)
      .select()

    console.log('[Verify] Profile update result:', { error: profileError, data: updateData })

    if (profileError) {
      console.error('[Verify] Error updating profile:', profileError)
      return NextResponse.redirect(`${origin}/owner/dashboard?error=profile_update_failed`)
    }

    // Clear the token from user metadata
    const { error: metaError } = await adminSupabase.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...user.user_metadata,
        verification_token: null,
        verification_expires: null,
      },
    })

    if (metaError) {
      console.error('[Verify] Error clearing token:', metaError)
    }

    console.log('[Verify] Success! Redirecting to dashboard')

    // Redirect to dashboard with success
    return NextResponse.redirect(`${origin}/owner/dashboard?verified=true`)
  } catch (error) {
    console.error('[Verify] Unexpected error:', error)
    return NextResponse.redirect(`${origin}/auth/login?error=unexpected_error`)
  }
}
