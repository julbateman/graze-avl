import { createAdminClient } from '@/lib/supabase/admin'
import {
  easternDayBoundsUTC,
  getEasternDay,
  sessionsToCreate,
  type ExistingSessionRow,
  type ScheduleRow,
} from '@/lib/sessions/schedule-window'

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

  // --- Step 2: Today's date in Asheville ---
  const today = getEasternDay(nowUTC)
  const { start: etDayStartUTC, end: etDayEndUTC } = easternDayBoundsUTC(today)

  // --- Step 3: Get today's schedules ---
  const { data: schedules, error: schedErr } = await admin
    .from('truck_schedules')
    .select('*')
    .eq('day_of_week', today.dayOfWeek)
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

  // --- Step 5: Create missing sessions (see sessionsToCreate for the rules) ---
  const toCreate = sessionsToCreate(
    schedules as ScheduleRow[],
    (existingSessions ?? []) as ExistingSessionRow[],
    today,
    nowUTC
  )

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
