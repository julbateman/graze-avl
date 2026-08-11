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

  // Check for existing schedules to prevent duplicates
  const { data: existing } = await admin
    .from('truck_schedules')
    .select('day_of_week')
    .eq('truck_id', truck_id)
    .eq('venue_id', venue_id)
    .eq('start_time', start_time)
    .eq('end_time', end_time)
    .eq('is_active', true)
    .in('day_of_week', days)

  const existingDays = new Set((existing || []).map((e: { day_of_week: number }) => e.day_of_week))
  const newDays = (days as number[]).filter(d => !existingDays.has(d))

  if (newDays.length === 0) {
    return NextResponse.json({ error: 'These schedule slots already exist' }, { status: 400 })
  }

  // Create one schedule row per day (only for days that don't already exist)
  const rows = newDays.map((day_of_week) => ({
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
