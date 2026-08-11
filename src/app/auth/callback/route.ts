import { createClient } from '@/lib/supabase/server'
import { completeTruckClaim } from '@/lib/claims'
import { NextResponse } from 'next/server'

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const tokenHash = searchParams.get('token_hash')
  const type = searchParams.get('type')
  const next = searchParams.get('next') ?? '/'

  // Claim flow parameters
  const claimId = searchParams.get('claim_id')
  const truckId = searchParams.get('truck_id')

  const supabase = await createClient()
  let authError = null

  // Handle code exchange (normal OAuth/email flow)
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    authError = error
  }
  // Handle magic link or invite token hash
  else if (tokenHash && type) {
    // For invite links, user needs to set password first
    // Redirect to password setup page with the token
    if (type === 'invite') {
      const forwardedHost = request.headers.get('x-forwarded-host')
      const isLocalEnv = process.env.NODE_ENV === 'development'
      const passwordSetupUrl = `/auth/set-password?token_hash=${tokenHash}&claim_id=${claimId || ''}&truck_id=${truckId || ''}`

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${passwordSetupUrl}`)
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${passwordSetupUrl}`)
      } else {
        return NextResponse.redirect(`${origin}${passwordSetupUrl}`)
      }
    }

    const { error } = await supabase.auth.verifyOtp({
      type: type as 'magiclink' | 'signup' | 'recovery' | 'invite' | 'email',
      token_hash: tokenHash,
    })
    authError = error
  }

  if (authError) {
    return NextResponse.redirect(`${origin}/auth/login?error=Could not authenticate`)
  }

  // Get the authenticated user
  const { data: { user } } = await supabase.auth.getUser()

  // Handle claim flow - associate user with truck.
  //
  // claim_id and truck_id arrive as query params, so they are entirely
  // attacker-controlled. completeTruckClaim re-verifies that the claim exists,
  // was approved by an admin, points at this truck, and was issued to this
  // user's email address before transferring any ownership.
  if (user && claimId && truckId) {
    try {
      const result = await completeTruckClaim({
        userId: user.id,
        userEmail: user.email,
        claimId,
        truckId,
        displayName: user.user_metadata?.display_name ?? null,
      })

      if (!result.ok) {
        console.error('Claim rejected during auth callback:', result.error)
      }

      // Approved claimants land on their dashboard. A rejected claim still
      // signed in successfully, so send them to the map rather than an error.
      const forwardedHost = request.headers.get('x-forwarded-host')
      const isLocalEnv = process.env.NODE_ENV === 'development'
      const redirectUrl = result.ok ? '/owner/dashboard' : '/'

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${redirectUrl}`)
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${redirectUrl}`)
      } else {
        return NextResponse.redirect(`${origin}${redirectUrl}`)
      }
    } catch (error) {
      console.error('Error processing claim:', error)
      // Fall through to the normal redirect below.
    }
  }

  // Normal redirect
  const forwardedHost = request.headers.get('x-forwarded-host')
  const isLocalEnv = process.env.NODE_ENV === 'development'
  if (isLocalEnv) {
    return NextResponse.redirect(`${origin}${next}`)
  } else if (forwardedHost) {
    return NextResponse.redirect(`https://${forwardedHost}${next}`)
  } else {
    return NextResponse.redirect(`${origin}${next}`)
  }
}
