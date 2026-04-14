import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const token = searchParams.get('token')

  if (!token) {
    return NextResponse.redirect(`${origin}/auth/login?error=Invalid verification link`)
  }

  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      // User not logged in, redirect to login with token to verify after
      return NextResponse.redirect(`${origin}/auth/login?verify_token=${token}`)
    }

    // Verify token matches
    const storedToken = user.user_metadata?.verification_token
    const expiresAt = user.user_metadata?.verification_expires

    if (!storedToken || storedToken !== token) {
      return NextResponse.redirect(`${origin}/owner/dashboard?error=Invalid verification link`)
    }

    if (expiresAt && new Date(expiresAt) < new Date()) {
      return NextResponse.redirect(`${origin}/owner/dashboard?error=Verification link expired`)
    }

    // Mark profile as verified
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const adminSupabase = createAdminClient() as any

    const { error: profileError } = await adminSupabase
      .from('profiles')
      .update({ email_verified: true })
      .eq('id', user.id)

    if (profileError) {
      console.error('Error updating profile:', profileError)
      return NextResponse.redirect(`${origin}/owner/dashboard?error=Verification failed`)
    }

    // Clear the token from user metadata
    await adminSupabase.auth.admin.updateUserById(user.id, {
      user_metadata: {
        ...user.user_metadata,
        verification_token: null,
        verification_expires: null,
      },
    })

    // Redirect to dashboard with success
    return NextResponse.redirect(`${origin}/owner/dashboard?verified=true`)
  } catch (error) {
    console.error('Verification error:', error)
    return NextResponse.redirect(`${origin}/auth/login?error=Verification failed`)
  }
}
