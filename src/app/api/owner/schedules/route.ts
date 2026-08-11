import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Verify user is owner of the truck
async function verifyOwner(truckId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: truck } = await (supabase as any)
    .from('trucks')
    .select('id, owner_id')
    .eq('id', truckId)
    .eq('owner_id', user.id)
    .single()

  if (!truck) return null
  return { user, truck }
}

// Get schedules for a truck
export async function GET(request: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  // Get user's truck
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: truck } = await (supabase as any)
    .from('trucks')
    .select('id')
    .eq('owner_id', user.id)
    .single()

  if (!truck) return NextResponse.json({ error: 'No truck found' }, { status: 404 })

  // Get schedules for this truck
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: schedules, error } = await (supabase as any)
    .from('truck_schedules')
    .select('*, venue:venues(*)')
    .eq('truck_id', truck.id)
    .eq('is_active', true)
    .order('day_of_week', { ascending: true })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ schedules })
}

// Create new schedule(s)
export async function POST(request: Request) {
  const { truck_id, venue_id, days, start_time, end_time } = await request.json()

  if (!truck_id || !venue_id || !days?.length || !start_time || !end_time) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
  }

  const owner = await verifyOwner(truck_id)
  if (!owner) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const supabase = await createClient()

  // Check for existing schedules to prevent duplicates
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: existing } = await (supabase as any)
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

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data, error } = await (supabase as any)
    .from('truck_schedules')
    .insert(rows)
    .select('*, venue:venues(*)')

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ schedules: data })
}

// Delete a schedule (soft delete - set is_active to false)
export async function DELETE(request: Request) {
  const { schedule_id, truck_id } = await request.json()

  if (!schedule_id || !truck_id) {
    return NextResponse.json({ error: 'Missing schedule_id or truck_id' }, { status: 400 })
  }

  const owner = await verifyOwner(truck_id)
  if (!owner) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const supabase = await createClient()

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from('truck_schedules')
    .update({ is_active: false })
    .eq('id', schedule_id)
    .eq('truck_id', truck_id) // Extra safety check

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  return NextResponse.json({ ok: true })
}
