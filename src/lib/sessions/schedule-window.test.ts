import { describe, expect, it } from 'vitest'
import {
  easternDayBoundsUTC,
  easternTimeToUTC,
  getEasternDay,
  sessionsToCreate,
  type ScheduleRow,
} from './schedule-window'

describe('getEasternDay', () => {
  it('uses EDT (UTC-4) in summer', () => {
    // Tue 15 Jul 2025, 14:00 UTC = 10:00 in Asheville.
    expect(getEasternDay(new Date('2025-07-15T14:00:00Z'))).toEqual({
      year: 2025,
      month: 6,
      day: 15,
      dayOfWeek: 2,
      offsetHours: 4,
    })
  })

  it('uses EST (UTC-5) in winter', () => {
    // Wed 15 Jan 2025, 14:00 UTC = 09:00 in Asheville.
    expect(getEasternDay(new Date('2025-01-15T14:00:00Z'))).toMatchObject({
      day: 15,
      dayOfWeek: 3,
      offsetHours: 5,
    })
  })

  it('is still "yesterday" in Asheville late in the evening, after UTC midnight', () => {
    // 02:30 UTC on Saturday is 22:30 Friday in Asheville. The cron must match
    // Friday's schedules, not Saturday's.
    expect(getEasternDay(new Date('2025-08-02T02:30:00Z'))).toMatchObject({
      month: 7,
      day: 1,
      dayOfWeek: 5,
    })
  })
})

describe('easternDayBoundsUTC / easternTimeToUTC', () => {
  const summerDay = getEasternDay(new Date('2025-07-15T14:00:00Z'))

  it('spans local midnight to midnight', () => {
    const { start, end } = easternDayBoundsUTC(summerDay)
    expect(start.toISOString()).toBe('2025-07-15T04:00:00.000Z')
    expect(end.toISOString()).toBe('2025-07-16T04:00:00.000Z')
  })

  it('converts a local schedule time to UTC, with or without seconds', () => {
    expect(easternTimeToUTC(summerDay, '16:30').toISOString()).toBe('2025-07-15T20:30:00.000Z')
    expect(easternTimeToUTC(summerDay, '16:30:00').toISOString()).toBe('2025-07-15T20:30:00.000Z')
  })
})

describe('sessionsToCreate', () => {
  // Tuesday 15 July 2025, 13:00 in Asheville.
  const now = new Date('2025-07-15T17:00:00Z')
  const today = getEasternDay(now)

  const schedule = (overrides: Partial<ScheduleRow> = {}): ScheduleRow => ({
    id: 'sched-1',
    truck_id: 'truck-1',
    venue_id: 'venue-1',
    start_time: '16:00',
    end_time: '21:00',
    ...overrides,
  })

  it('creates a scheduled — never live — session for an upcoming window', () => {
    expect(sessionsToCreate([schedule()], [], today, now)).toEqual([
      {
        truck_id: 'truck-1',
        venue_id: 'venue-1',
        schedule_id: 'sched-1',
        status: 'scheduled',
        starts_at: '2025-07-15T20:00:00.000Z',
        ends_at: '2025-07-16T01:00:00.000Z',
        went_live_at: null,
      },
    ])
  })

  it('still creates a session whose window is already under way', () => {
    const lunch = schedule({ start_time: '11:00', end_time: '14:00' })
    expect(sessionsToCreate([lunch], [], today, now)).toHaveLength(1)
  })

  it('skips a window that has already ended, so no pin is born stale', () => {
    const breakfast = schedule({ start_time: '07:00', end_time: '10:00' })
    expect(sessionsToCreate([breakfast], [], today, now)).toEqual([])
  })

  it('skips a window ending exactly now', () => {
    const endsNow = schedule({ start_time: '10:00', end_time: '13:00' })
    expect(sessionsToCreate([endsNow], [], today, now)).toEqual([])
  })

  it('does not duplicate a session the schedule already produced today', () => {
    const existing = [{ truck_id: 'truck-1', venue_id: 'venue-1', schedule_id: 'sched-1' }]
    expect(sessionsToCreate([schedule()], existing, today, now)).toEqual([])
  })

  it("respects a session the owner made by hand at the same venue (no schedule_id)", () => {
    // Includes sessions the owner closed early: re-creating them would put the
    // truck back on the map after the owner said they'd left.
    const existing = [{ truck_id: 'truck-1', venue_id: 'venue-1', schedule_id: null }]
    expect(sessionsToCreate([schedule()], existing, today, now)).toEqual([])
  })

  it('still creates sessions for the same truck at a different venue', () => {
    const existing = [{ truck_id: 'truck-1', venue_id: 'venue-2', schedule_id: 'other' }]
    expect(sessionsToCreate([schedule()], existing, today, now)).toHaveLength(1)
  })
})
