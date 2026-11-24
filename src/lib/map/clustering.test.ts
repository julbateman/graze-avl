import { describe, expect, it } from 'vitest'
import type { BBox } from 'geojson'
import {
  createVenueClusterIndex,
  expandBounds,
  getVisibleClusters,
  toPointFeatures,
  type ClusterFeature,
  type VenueGroup,
} from './clustering'

const venue = (id: string, lat: number, lng: number, live: number, total: number): VenueGroup => ({
  venueId: id,
  venueName: id,
  lat,
  lng,
  sessions: [],
  liveCount: live,
  totalCount: total,
})

// Two breweries ~150 m apart on the South Slope, and one in West Asheville.
const SOUTH_SLOPE_A = venue('a', 35.5885, -82.5535, 1, 2)
const SOUTH_SLOPE_B = venue('b', 35.5895, -82.5525, 2, 3)
const WEST_AVL = venue('c', 35.5790, -82.5960, 0, 1)

const ASHEVILLE_VIEW: BBox = [-82.65, 35.54, -82.5, 35.64]

const setup = (groups: VenueGroup[]) => {
  const points = toPointFeatures(groups)
  return { points, index: createVenueClusterIndex(points) }
}

describe('expandBounds', () => {
  it('grows the box by 10% of its size on every side', () => {
    expect(expandBounds([0, 0, 10, 20])).toEqual([-1, -2, 11, 22])
  })

  it('accepts a custom ratio', () => {
    expect(expandBounds([0, 0, 10, 10], 0)).toEqual([0, 0, 10, 10])
  })
})

describe('getVisibleClusters', () => {
  it('returns every venue unclustered before the map reports bounds', () => {
    const { points, index } = setup([SOUTH_SLOPE_A, SOUTH_SLOPE_B, WEST_AVL])
    const result = getVisibleClusters(index, points, null, 12)
    expect(result).toHaveLength(3)
    expect(result.every((f) => f.properties.cluster === false)).toBe(true)
  })

  it('merges nearby venues at city zoom and sums their truck counts', () => {
    const { points, index } = setup([SOUTH_SLOPE_A, SOUTH_SLOPE_B, WEST_AVL])
    const result = getVisibleClusters(index, points, ASHEVILLE_VIEW, 12)

    const clusters = result.filter((f): f is ClusterFeature => f.properties.cluster)
    expect(clusters).toHaveLength(1)
    expect(clusters[0].properties).toMatchObject({
      point_count: 2,
      totalTrucks: 5,
      liveCount: 3,
    })
    expect(result).toHaveLength(2) // the cluster + West Asheville on its own
  })

  it('splits clusters back into single venues at street zoom', () => {
    const { points, index } = setup([SOUTH_SLOPE_A, SOUTH_SLOPE_B, WEST_AVL])
    const result = getVisibleClusters(index, points, ASHEVILLE_VIEW, 17)
    expect(result).toHaveLength(3)
    expect(result.some((f) => f.properties.cluster)).toBe(false)
  })

  it('floors fractional zoom levels from the map', () => {
    const { points, index } = setup([SOUTH_SLOPE_A, SOUTH_SLOPE_B])
    const atInt = getVisibleClusters(index, points, ASHEVILLE_VIEW, 12)
    const atFrac = getVisibleClusters(index, points, ASHEVILLE_VIEW, 12.9)
    expect(atFrac).toEqual(atInt)
  })

  it('still shows a venue sitting exactly on the viewport edge', () => {
    // The reason expandBounds exists: without the buffer, an edge pin flickers.
    const edge = venue('edge', 35.6, -82.5, 1, 1)
    const { points, index } = setup([edge])
    const result = getVisibleClusters(index, points, [-82.6, 35.5, -82.5, 35.6], 16)
    expect(result).toHaveLength(1)
  })

  it('excludes venues well outside the viewport', () => {
    const { points, index } = setup([WEST_AVL])
    const downtownOnly: BBox = [-82.56, 35.59, -82.54, 35.6]
    expect(getVisibleClusters(index, points, downtownOnly, 16)).toEqual([])
  })
})
