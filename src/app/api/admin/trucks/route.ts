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
  const admin = await verifyAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const body = await request.json()
  const { id, ...updates } = body

  if (!id) {
    return NextResponse.json({ error: 'Missing truck id' }, { status: 400 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminSupabase = createAdminClient() as any

  const { data, error } = await adminSupabase
    .from('trucks')
    .update(updates)
    .eq('id', id)
    .select()
    .single()

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true, truck: data })
}

export async function DELETE(request: Request) {
  const admin = await verifyAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await request.json()

  if (!id) {
    return NextResponse.json({ error: 'Missing truck id' }, { status: 400 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const adminSupabase = createAdminClient() as any

  // Check for active live session
  const { data: liveSession } = await adminSupabase
    .from('truck_sessions')
    .select('id')
    .eq('truck_id', id)
    .eq('status', 'live')
    .single()

  if (liveSession) {
    return NextResponse.json(
      { error: 'Cannot delete truck with active live session' },
      { status: 400 }
    )
  }

  // Delete all sessions for this truck first
  await adminSupabase
    .from('truck_sessions')
    .delete()
    .eq('truck_id', id)

  // Delete all schedules for this truck
  await adminSupabase
    .from('truck_schedules')
    .delete()
    .eq('truck_id', id)

  // Delete the truck
  const { error } = await adminSupabase
    .from('trucks')
    .delete()
    .eq('id', id)

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ success: true })
}
