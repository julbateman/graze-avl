import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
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

  // Handle claim flow - associate user with truck
  if (user && claimId && truckId) {
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const adminSupabase = createAdminClient() as any

      // Update user's role to truck_owner if they're not already
      type ProfileRole = { role: string }
      const { data: profile } = await adminSupabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single() as { data: ProfileRole | null }

      if (!profile) {
        // Profile doesn't exist - create it (trigger may have failed)
        const displayName = user.user_metadata?.display_name || null
        const { error: createError } = await adminSupabase
          .from('profiles')
          .insert({
            id: user.id,
            role: 'truck_owner',
            display_name: displayName,
          })
        if (createError) {
          console.error('Error creating profile:', createError)
        }
      } else if (profile.role !== 'truck_owner') {
        const { error: updateError } = await adminSupabase
          .from('profiles')
          .update({ role: 'truck_owner' })
          .eq('id', user.id)
        if (updateError) {
          console.error('Error updating profile role:', updateError)
        }
      }

      // Update the truck to be owned by this user
      const { error: truckError, data: updatedTruck } = await adminSupabase
        .from('trucks')
        .update({
          owner_id: user.id,
          claimed: true,
        })
        .eq('id', truckId)
        .eq('claimed', false) // Only update if not already claimed
        .select()
        .single()

      if (truckError || !updatedTruck) {
        console.error('Error claiming truck:', truckError || 'Truck may already be claimed')
      }

      // Redirect to owner dashboard
      const forwardedHost = request.headers.get('x-forwarded-host')
      const isLocalEnv = process.env.NODE_ENV === 'development'
      const redirectUrl = '/owner/dashboard'

      if (isLocalEnv) {
        return NextResponse.redirect(`${origin}${redirectUrl}`)
      } else if (forwardedHost) {
        return NextResponse.redirect(`https://${forwardedHost}${redirectUrl}`)
      } else {
        return NextResponse.redirect(`${origin}${redirectUrl}`)
      }
    } catch (error) {
      console.error('Error processing claim:', error)
      // Still redirect to dashboard, they can sort it out there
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
