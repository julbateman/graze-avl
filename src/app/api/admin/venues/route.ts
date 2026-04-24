import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

async function verifyAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single<{ is_admin: boolean }>()
  if (!profile?.is_admin) return null
  return user
}

export async function PATCH(request: Request) {
  const user = await verifyAdmin()
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const body = await request.json()
  const { id, verified, hidden, name, address, category, lat, lng } = body

  if (!id) {
    return NextResponse.json({ error: 'Missing venue id' }, { status: 400 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any

  // Build update object - only include fields that were provided
  const updates: Record<string, unknown> = {}
  if (typeof verified === 'boolean') updates.verified = verified
  if (typeof hidden === 'boolean') updates.hidden = hidden
  if (name !== undefined) updates.name = name?.trim() || null
  if (address !== undefined) updates.address = address || null
  if (category !== undefined) updates.category = category || 'other'
  if (lat !== undefined) updates.lat = lat ? parseFloat(lat) : null
  if (lng !== undefined) updates.lng = lng ? parseFloat(lng) : null

  const { data, error } = await admin
    .from('venues')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ data })
}

export async function DELETE(request: Request) {
  const user = await verifyAdmin()
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { id } = await request.json()

  if (!id) {
    return NextResponse.json({ error: 'Missing venue id' }, { status: 400 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any

  // Check for active or upcoming sessions at this venue
  const { data: activeSessions } = await admin
    .from('truck_sessions')
    .select('id')
    .eq('venue_id', id)
    .in('status', ['live', 'scheduled'])

  if (activeSessions && activeSessions.length > 0) {
    return NextResponse.json(
      { error: `Cannot delete venue with ${activeSessions.length} active/scheduled sessions` },
      { status: 400 }
    )
  }

  // Delete the venue
  const { error } = await admin
    .from('venues')
    .delete()
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
