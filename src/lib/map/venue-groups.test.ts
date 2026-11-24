import { describe, expect, it } from 'vitest'
import { groupSessionsByVenue, type GroupableSession } from './venue-groups'

const HI_WIRE = { id: 'v-hiwire', name: 'Hi-Wire RAD', lat: 35.5781, lng: -82.5701 }
const BURIAL = { id: 'v-burial', name: 'Burial Forestry Camp', lat: '35.5640', lng: '-82.5550' }

let n = 0
const session = (
  venue: GroupableSession['venue'],
  status: 'live' | 'scheduled' = 'scheduled'
): GroupableSession => {
  n += 1
  return { id: `s${n}`, status, truck: { id: `t${n}`, name: `Truck ${n}` }, venue }
}

describe('groupSessionsByVenue', () => {
  it('collapses several trucks at one venue into one pin with counts', () => {
    const groups = groupSessionsByVenue([
      session(HI_WIRE, 'live'),
      session(HI_WIRE, 'scheduled'),
      session(HI_WIRE, 'live'),
    ])

    expect(groups).toHaveLength(1)
    expect(groups[0]).toMatchObject({
      venueId: 'v-hiwire',
      venueName: 'Hi-Wire RAD',
      liveCount: 2,
      totalCount: 3,
    })
    expect(groups[0].sessions).toHaveLength(3)
  })

  it('keeps venues separate and preserves first-seen order', () => {
    const groups = groupSessionsByVenue([session(BURIAL), session(HI_WIRE), session(BURIAL)])
    expect(groups.map((g) => g.venueId)).toEqual(['v-burial', 'v-hiwire'])
    expect(groups.map((g) => g.totalCount)).toEqual([2, 1])
  })

  it('converts string coordinates from Postgres numerics into numbers', () => {
    const [group] = groupSessionsByVenue([session(BURIAL)])
    expect(group.lat).toBe(35.564)
    expect(group.lng).toBe(-82.555)
  })

  it('leaves sessions with no venue or no coordinates off the map', () => {
    const groups = groupSessionsByVenue([
      session(null),
      session({ ...HI_WIRE, id: 'v-nolat', lat: null }),
      session({ ...HI_WIRE, id: 'v-empty', lng: '' }),
      session({ ...HI_WIRE, id: 'v-junk', lat: 'n/a' }),
    ])
    expect(groups).toEqual([])
  })

  it('returns an empty list for no sessions', () => {
    expect(groupSessionsByVenue([])).toEqual([])
  })
})
