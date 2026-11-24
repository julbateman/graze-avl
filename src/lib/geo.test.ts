import { describe, expect, it } from 'vitest'
import { RECOMMEND_RADIUS_M, distanceInMeters } from './geo'

// Two real Asheville points roughly 1.1 km apart.
const PACK_SQUARE = { latitude: 35.5946, longitude: -82.5515 }
const HI_WIRE_SOUTH_SLOPE = { latitude: 35.5896, longitude: -82.5544 }

describe('distanceInMeters', () => {
  it('is zero for the same point', () => {
    expect(distanceInMeters(PACK_SQUARE, PACK_SQUARE)).toBe(0)
  })

  it('is symmetric', () => {
    expect(distanceInMeters(PACK_SQUARE, HI_WIRE_SOUTH_SLOPE)).toBeCloseTo(
      distanceInMeters(HI_WIRE_SOUTH_SLOPE, PACK_SQUARE),
      6
    )
  })

  it('matches the known length of one degree of latitude (~111.2 km)', () => {
    const d = distanceInMeters({ latitude: 35, longitude: -82 }, { latitude: 36, longitude: -82 })
    expect(d).toBeGreaterThan(111_000)
    expect(d).toBeLessThan(111_400)
  })

  it('shrinks longitude distance with latitude (cos 35.6° ≈ 0.81)', () => {
    const atEquator = distanceInMeters({ latitude: 0, longitude: 0 }, { latitude: 0, longitude: 1 })
    const inAsheville = distanceInMeters(
      { latitude: 35.6, longitude: -82.5 },
      { latitude: 35.6, longitude: -81.5 }
    )
    expect(inAsheville / atEquator).toBeCloseTo(Math.cos((35.6 * Math.PI) / 180), 2)
  })

  it('puts two downtown points about 600 m apart', () => {
    const d = distanceInMeters(PACK_SQUARE, HI_WIRE_SOUTH_SLOPE)
    expect(d).toBeGreaterThan(550)
    expect(d).toBeLessThan(700)
  })
})

describe('recommendation radius', () => {
  // ~0.0027° of latitude is ~300 m. These pin the gate's behaviour at the edge.
  const truck = { latitude: 35.5946, longitude: -82.5515 }

  it('allows a customer standing ~250 m away', () => {
    const customer = { latitude: truck.latitude + 0.00225, longitude: truck.longitude }
    expect(distanceInMeters(truck, customer)).toBeLessThanOrEqual(RECOMMEND_RADIUS_M)
  })

  it('rejects a customer ~350 m away', () => {
    const customer = { latitude: truck.latitude + 0.00315, longitude: truck.longitude }
    expect(distanceInMeters(truck, customer)).toBeGreaterThan(RECOMMEND_RADIUS_M)
  })
})
