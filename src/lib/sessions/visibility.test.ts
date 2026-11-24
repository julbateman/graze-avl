import { describe, expect, it } from 'vitest'
import { isVisibleOnMap } from './visibility'

describe('isVisibleOnMap', () => {
  const now = new Date('2025-07-15T20:00:00Z')
  const visible = {
    ends_at: '2025-07-15T22:00:00Z',
    truck: { hidden: false },
    venue: { hidden: false },
  }

  it('shows a session that has not ended', () => {
    expect(isVisibleOnMap(visible, now)).toBe(true)
  })

  it('hides a session the moment its end time passes, without waiting for cron', () => {
    expect(isVisibleOnMap({ ...visible, ends_at: '2025-07-15T19:59:59Z' }, now)).toBe(false)
  })

  it('hides a session ending exactly now', () => {
    expect(isVisibleOnMap({ ...visible, ends_at: now.toISOString() }, now)).toBe(false)
  })

  it('hides sessions for trucks or venues an admin has hidden', () => {
    expect(isVisibleOnMap({ ...visible, truck: { hidden: true } }, now)).toBe(false)
    expect(isVisibleOnMap({ ...visible, venue: { hidden: true } }, now)).toBe(false)
  })

  it('treats a missing venue or a null hidden flag as not hidden', () => {
    expect(isVisibleOnMap({ ...visible, venue: null }, now)).toBe(true)
    expect(isVisibleOnMap({ ...visible, truck: { hidden: null } }, now)).toBe(true)
  })
})
