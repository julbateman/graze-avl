import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  // Get current user
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { claimId, truckId } = await request.json()

  if (!truckId) {
    return NextResponse.json({ error: 'Missing truck ID' }, { status: 400 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminSupabase = createAdminClient() as any

  // Update profile to truck_owner role
  const { data: profile } = await adminSupabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single()

  if (!profile) {
    // Create profile
    const { error: createError } = await adminSupabase
      .from('profiles')
      .insert({
        id: user.id,
        role: 'truck_owner',
        display_name: user.user_metadata?.display_name || null,
      })
    if (createError) {
      console.error('Error creating profile:', createError)
    }
  } else if (profile.role !== 'truck_owner') {
    // Update role
    const { error: updateError } = await adminSupabase
      .from('profiles')
      .update({ role: 'truck_owner' })
      .eq('id', user.id)
    if (updateError) {
      console.error('Error updating profile:', updateError)
    }
  }

  // Claim the truck
  const { error: truckError, data: updatedTruck } = await adminSupabase
    .from('trucks')
    .update({
      owner_id: user.id,
      claimed: true,
    })
    .eq('id', truckId)
    .eq('claimed', false) // Only if not already claimed
    .select()
    .single()

  if (truckError) {
    console.error('Error claiming truck:', truckError)
    return NextResponse.json(
      { error: 'Failed to claim truck. It may already be claimed.' },
      { status: 400 }
    )
  }

  return NextResponse.json({ success: true, truck: updatedTruck })
}
