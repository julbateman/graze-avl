import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { hiWireRad } from './hi-wire-rad'

const fixture = readFileSync(join(__dirname, '__fixtures__', 'hi-wire-rad.html'), 'utf8')
const parse = hiWireRad.parse

describe('Hi-Wire RAD parser — saved page', () => {
  const slots = parse(fixture)

  it('finds every truck slot on the page', () => {
    // 8 day-by-day truck slots + Summit Coffee every day of the week.
    expect(slots).toHaveLength(15)
  })

  it('reads the Sunday line-up in order', () => {
    expect(slots.filter((s) => s.dayOfWeek === 0 && s.truckName !== 'Summit Coffee')).toEqual([
      { truckName: 'Happy Belly', dayOfWeek: 0, startTime: '12:00', endTime: '15:00' },
      { truckName: 'Blue Collar Diner', dayOfWeek: 0, startTime: '16:00', endTime: '21:00' },
    ])
  })

  it('expands "Monday - Wednesday" into three slots', () => {
    const blueCollarWeekdays = slots
      .filter((s) => s.truckName === 'Blue Collar Diner' && s.dayOfWeek !== 0)
      .map((s) => s.dayOfWeek)
    expect(blueCollarWeekdays).toEqual([1, 2, 3])
  })

  it('picks up Summit Coffee from its separate "daily" block', () => {
    const summit = slots.filter((s) => s.truckName === 'Summit Coffee')
    expect(summit.map((s) => s.dayOfWeek)).toEqual([0, 1, 2, 3, 4, 5, 6])
    expect(new Set(summit.map((s) => `${s.startTime}-${s.endTime}`))).toEqual(new Set(['08:00-14:00']))
  })

  it('never emits a slot that starts and ends at the same time', () => {
    expect(slots.every((s) => s.startTime !== s.endTime)).toBe(true)
  })
})

describe('Hi-Wire RAD parser — defensive cases', () => {
  it("ignores the venue's own opening hours, which look like a truck slot", () => {
    const html = '<p>Sunday:</p><p>Hours: 12pm-9pm</p><p>Taproom: 2pm-10pm</p><p>Happy Belly: Noon-3PM</p>'
    expect(parse(html).map((s) => s.truckName)).toEqual(['Happy Belly'])
  })

  it('drops slots that appear before any day heading', () => {
    expect(parse('<p>Happy Belly: Noon-3PM</p>')).toEqual([])
  })

  it('de-duplicates a slot listed twice', () => {
    const html = '<p>Sunday:</p><p>Happy Belly: Noon-3PM</p><p>Sunday:</p><p>Happy Belly: noon-3pm</p>'
    expect(parse(html)).toHaveLength(1)
  })

  it('returns an empty list, not an error, when the page has changed shape', () => {
    // The runner treats a drop to zero as a visible warning in /admin rather
    // than wiping the schedule, so "nothing found" must be a clean [].
    expect(parse('<html><body><h1>Page not found</h1></body></html>')).toEqual([])
  })
})
