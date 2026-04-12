import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

async function verifyAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: profile } = await supabase
    .from('profiles').select('is_admin').eq('id', user.id).single<{ is_admin: boolean }>()
  if (!profile?.is_admin) return null
  return user
}

export async function POST(request: Request) {
  const user = await verifyAdmin()
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { truck_id, venue_id, days, start_time, end_time } = await request.json()
  if (!truck_id || !venue_id || !days?.length || !start_time || !end_time) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any

  // Create one schedule row per day
  const rows = (days as number[]).map((day_of_week) => ({
    truck_id,
    venue_id,
    day_of_week,
    start_time,
    end_time,
    is_active: true,
  }))

  const { data, error } = await admin
    .from('truck_schedules')
    .insert(rows)
    .select('*, venue:venues(*)')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ schedules: data })
}

export async function DELETE(request: Request) {
  const user = await verifyAdmin()
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { schedule_id } = await request.json()
  if (!schedule_id) return NextResponse.json({ error: 'Missing schedule_id' }, { status: 400 })

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any
  const { error } = await admin
    .from('truck_schedules')
    .update({ is_active: false })
    .eq('id', schedule_id)

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
