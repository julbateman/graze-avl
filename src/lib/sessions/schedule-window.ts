/**
 * Turns recurring weekly schedules ("Tuesdays 4–9pm at Hi-Wire") into concrete
 * UTC session windows for today, in Asheville time.
 *
 * Pure and clock-free: callers pass `now`, so the cron job and the tests share
 * exactly the same code path.
 */

export const APP_TIME_ZONE = 'America/New_York'

/** Today's date in Asheville, plus the UTC offset (4 = EDT, 5 = EST) in effect now. */
export type EasternDay = {
  year: number
  /** 0-based, as in Date.UTC. */
  month: number
  day: number
  /** 0 = Sunday, matching truck_schedules.day_of_week. */
  dayOfWeek: number
  offsetHours: 4 | 5
}

export function getEasternDay(now: Date): EasternDay {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: APP_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  })
  const parts = Object.fromEntries(
    formatter.formatToParts(now).map(({ type, value }) => [type, value])
  )

  const year = parseInt(parts.year, 10)
  const month = parseInt(parts.month, 10) - 1
  const day = parseInt(parts.day, 10)
  const hour = parseInt(parts.hour, 10)

  // Eastern is UTC-4 in summer and UTC-5 in winter, so the gap between the
  // local hour and the UTC hour (mod 24) tells us which one is in effect.
  const offsetHours = (now.getUTCHours() - hour + 24) % 24 === 4 ? 4 : 5

  return {
    year,
    month,
    day,
    dayOfWeek: new Date(Date.UTC(year, month, day)).getUTCDay(),
    offsetHours,
  }
}

/** [start, end) of the Asheville calendar day, in UTC. */
export function easternDayBoundsUTC(d: EasternDay): { start: Date; end: Date } {
  return {
    start: new Date(Date.UTC(d.year, d.month, d.day, d.offsetHours)),
    end: new Date(Date.UTC(d.year, d.month, d.day + 1, d.offsetHours)),
  }
}

/** "16:30" or "16:30:00" on the given Asheville day, as a UTC instant. */
export function easternTimeToUTC(d: EasternDay, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number)
  return new Date(Date.UTC(d.year, d.month, d.day, h + d.offsetHours, m))
}

export type ScheduleRow = {
  id: string
  truck_id: string
  venue_id: string
  start_time: string
  end_time: string
}

export type ExistingSessionRow = {
  truck_id: string
  venue_id: string
  schedule_id: string | null
}

export type ScheduledSessionInsert = {
  truck_id: string
  venue_id: string
  schedule_id: string
  status: 'scheduled'
  starts_at: string
  ends_at: string
  went_live_at: null
}

/**
 * Which of today's schedules still need a session row created.
 *
 * Skips a schedule when:
 *  - it already produced a session today (matched by schedule_id), or
 *  - the same truck already has a session at the same venue today, which
 *    covers sessions the owner created or closed by hand, or
 *  - its window has already ended, so we never create a pin that is born stale.
 *
 * New sessions are always `scheduled`, never `live`. A schedule is a
 * prediction, not evidence the truck showed up.
 */
export function sessionsToCreate(
  schedules: ScheduleRow[],
  existing: ExistingSessionRow[],
  today: EasternDay,
  now: Date
): ScheduledSessionInsert[] {
  const existingScheduleIds = new Set(existing.map((s) => s.schedule_id).filter(Boolean))
  const existingTruckVenue = new Set(existing.map((s) => `${s.truck_id}:${s.venue_id}`))

  const out: ScheduledSessionInsert[] = []

  for (const s of schedules) {
    if (existingScheduleIds.has(s.id)) continue
    if (existingTruckVenue.has(`${s.truck_id}:${s.venue_id}`)) continue

    const startsAt = easternTimeToUTC(today, s.start_time)
    const endsAt = easternTimeToUTC(today, s.end_time)
    if (endsAt.getTime() <= now.getTime()) continue

    out.push({
      truck_id: s.truck_id,
      venue_id: s.venue_id,
      schedule_id: s.id,
      status: 'scheduled',
      starts_at: startsAt.toISOString(),
      ends_at: endsAt.toISOString(),
      went_live_at: null,
    })
  }

  return out
}
