import { createAdminClient } from '@/lib/supabase/admin'

/**
 * 1. Closes any stale live/scheduled sessions from previous days
 * 2. Creates sessions for today's active schedules if not already present
 */
export async function ensureScheduledSessionsForToday() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any
  const nowUTC = new Date()

  // --- Step 1: Close stale sessions from previous days ---
  const todayUTCStart = new Date(nowUTC)
  todayUTCStart.setUTCHours(0, 0, 0, 0)

  await admin
    .from('truck_sessions')
    .update({ status: 'closed', closed_at: nowUTC.toISOString() })
    .in('status', ['live', 'scheduled'])
    .lt('starts_at', todayUTCStart.toISOString())

  // Also close any sessions from today that have passed their ends_at
  await admin
    .from('truck_sessions')
    .update({ status: 'closed', closed_at: nowUTC.toISOString() })
    .eq('status', 'live')
    .lt('ends_at', nowUTC.toISOString())

  // --- Step 1b: Expire scheduled sessions the owner never confirmed ---
  //
  // Deliberately NOT promoting scheduled -> live here. A schedule is a
  // prediction, not evidence that the truck showed up; showing it as live is
  // exactly the stale-listing problem the product exists to solve. The owner
  // confirms via "Go live now" on the dashboard.
  //
  // Once the window has fully passed with no confirmation, the session is
  // expired so it stops appearing on tomorrow's map.
  await admin
    .from('truck_sessions')
    .update({ status: 'expired' })
    .eq('status', 'scheduled')
    .lt('ends_at', nowUTC.toISOString())

  // --- Step 2: Get current ET date for schedule matching ---
  const etFormatter = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
    hour12: false,
  })
  const parts = Object.fromEntries(
    etFormatter.formatToParts(nowUTC).map(({ type, value }) => [type, value])
  )
  const etYear = parseInt(parts.year)
  const etMonth = parseInt(parts.month) - 1
  const etDay = parseInt(parts.day)
  const etHour = parseInt(parts.hour === '24' ? '0' : parts.hour)
  const etMinute = parseInt(parts.minute)
  const etNow = new Date(etYear, etMonth, etDay, etHour, etMinute)
  const todayDow = etNow.getDay()

  // Determine ET offset (EST=-5h, EDT=-4h)
  const utcHour = nowUTC.getUTCHours()
  const offsetHours = (etHour - utcHour + 24) % 24 === 20 ? 4 : 5

  const etDayStartUTC = new Date(Date.UTC(etYear, etMonth, etDay, offsetHours, 0, 0))
  const etDayEndUTC = new Date(Date.UTC(etYear, etMonth, etDay + 1, offsetHours, 0, 0))

  // --- Step 3: Get today's schedules ---
  const { data: schedules, error: schedErr } = await admin
    .from('truck_schedules')
    .select('*')
    .eq('day_of_week', todayDow)
    .eq('is_active', true)

  if (schedErr || !schedules || schedules.length === 0) return

  // --- Step 4: Check which already have a session today ---
  // Include 'closed' to prevent re-creating sessions that were manually closed
  const { data: existingSessions } = await admin
    .from('truck_sessions')
    .select('truck_id, venue_id, schedule_id, status')
    .gte('starts_at', etDayStartUTC.toISOString())
    .lt('starts_at', etDayEndUTC.toISOString())
    .in('status', ['live', 'scheduled', 'closed'])

  // Deduplicate by schedule_id (most reliable) and truck_id:venue_id fallback
  type SessionRow = { truck_id: string; venue_id: string; schedule_id: string | null; status: string }
  const existingScheduleIds = new Set(
    ((existingSessions ?? []) as SessionRow[]).filter((s: SessionRow) => s.schedule_id).map((s: SessionRow) => s.schedule_id)
  )
  const existingTruckVenue = new Set(
    ((existingSessions ?? []) as SessionRow[]).map((s: SessionRow) => `${s.truck_id}:${s.venue_id}`)
  )

  // --- Step 5: Create missing sessions ---
  type ScheduleRow = { id: string; truck_id: string; venue_id: string; start_time: string; end_time: string }
  const toCreate = (schedules as ScheduleRow[])
    .filter((s: ScheduleRow) => !existingScheduleIds.has(s.id) && !existingTruckVenue.has(`${s.truck_id}:${s.venue_id}`))
    .map((s: ScheduleRow) => {
      const [startH, startM] = s.start_time.split(':').map(Number)
      const [endH, endM] = s.end_time.split(':').map(Number)

      const startsAt = new Date(Date.UTC(etYear, etMonth, etDay, startH + offsetHours, startM, 0))
      const endsAt = new Date(Date.UTC(etYear, etMonth, etDay, endH + offsetHours, endM, 0))

      if (endsAt <= nowUTC) return null

      // Always 'scheduled'. Only the owner going live promotes a session, so
      // a pin never claims a truck is present without the owner saying so.
      return {
        truck_id: s.truck_id,
        venue_id: s.venue_id,
        schedule_id: s.id,
        status: 'scheduled',
        starts_at: startsAt.toISOString(),
        ends_at: endsAt.toISOString(),
        went_live_at: null,
      }
    })
    .filter(Boolean)

  if (toCreate.length > 0) {
    // Concurrent cleanup runs can race between the read above and this insert.
    // The unique index on (schedule_id, session_date) from migration 00006
    // makes the loser a no-op instead of a duplicate pin.
    const { error } = await admin
      .from('truck_sessions')
      .upsert(toCreate, {
        onConflict: 'schedule_id,session_date',
        ignoreDuplicates: true,
      })

    if (error) {
      console.error('ensureScheduledSessionsForToday: insert failed', error)
    }
  }
}
