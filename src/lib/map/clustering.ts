import Supercluster from 'supercluster'
import type { BBox } from 'geojson'

/**
 * Proximity clustering for the live map, kept free of React so it can be
 * unit-tested directly. `useSupercluster` is a thin memoizing wrapper.
 *
 * The unit being clustered is a venue (a brewery, a lot), not a truck: several
 * trucks at one venue are already grouped before they reach this module.
 */

export type VenueGroup = {
  venueId: string
  venueName: string
  lat: number
  lng: number
  sessions: Array<{
    id: string
    status: string
    truck: { id: string; name: string }
  }>
  liveCount: number
  totalCount: number
}

export type ClusterFeature = {
  type: 'Feature'
  id: number
  geometry: {
    type: 'Point'
    coordinates: [number, number]
  }
  properties: {
    cluster: true
    cluster_id: number
    point_count: number
    point_count_abbreviated: number | string
    /** Trucks across every venue in the cluster, live or scheduled. */
    totalTrucks: number
    liveCount: number
  }
}

export type PointFeature = {
  type: 'Feature'
  geometry: {
    type: 'Point'
    coordinates: [number, number]
  }
  properties: {
    cluster: false
    venueGroup: VenueGroup
  }
}

export type ClusterOrPoint = ClusterFeature | PointFeature

type PointProperties = { cluster: false; venueGroup: VenueGroup }
type ClusterProperties = { totalTrucks: number; liveCount: number }

export type VenueClusterIndex = Supercluster<PointProperties, ClusterProperties>

export const CLUSTER_OPTIONS = {
  radius: 35,
  maxZoom: 14,
  minPoints: 2,
} as const

/** Fraction of the viewport added on each side when querying clusters. */
export const BOUNDS_BUFFER_RATIO = 0.1

export function toPointFeatures(groups: VenueGroup[]): PointFeature[] {
  return groups.map((group) => ({
    type: 'Feature',
    geometry: { type: 'Point', coordinates: [group.lng, group.lat] },
    properties: { cluster: false, venueGroup: group },
  }))
}

/**
 * Builds a Supercluster index whose clusters carry summed truck and live
 * counts, so a cluster pin can say "3 live" without walking its leaves.
 */
export function createVenueClusterIndex(points: PointFeature[]): VenueClusterIndex {
  const index: VenueClusterIndex = new Supercluster<PointProperties, ClusterProperties>({
    ...CLUSTER_OPTIONS,
    map: (props) => ({
      totalTrucks: props.venueGroup.totalCount,
      liveCount: props.venueGroup.liveCount,
    }),
    reduce: (accumulated, props) => {
      accumulated.totalTrucks += props.totalTrucks
      accumulated.liveCount += props.liveCount
    },
  })

  index.load(points as GeoJSON.Feature<GeoJSON.Point, PointProperties>[])
  return index
}

/**
 * Grows a [west, south, east, north] box by `ratio` of its size on every side.
 * Supercluster drops points that sit exactly on the query boundary, which made
 * pins at the edge of the screen flicker in and out while panning.
 */
export function expandBounds(bounds: BBox, ratio = BOUNDS_BUFFER_RATIO): BBox {
  const lngBuffer = (bounds[2] - bounds[0]) * ratio
  const latBuffer = (bounds[3] - bounds[1]) * ratio
  return [
    bounds[0] - lngBuffer,
    bounds[1] - latBuffer,
    bounds[2] + lngBuffer,
    bounds[3] + latBuffer,
  ]
}

/**
 * Clusters and single venues visible in the viewport at a zoom level.
 * Before the map reports its bounds, every venue is returned unclustered.
 */
export function getVisibleClusters(
  index: VenueClusterIndex,
  points: PointFeature[],
  bounds: BBox | null,
  zoom: number
): ClusterOrPoint[] {
  if (!bounds) return points

  return index.getClusters(expandBounds(bounds), Math.floor(zoom)).map((feature) => {
    if (feature.properties.cluster) {
      const props = feature.properties
      return {
        type: 'Feature',
        id: props.cluster_id,
        geometry: feature.geometry as ClusterFeature['geometry'],
        properties: {
          cluster: true,
          cluster_id: props.cluster_id,
          point_count: props.point_count,
          point_count_abbreviated: props.point_count_abbreviated,
          totalTrucks: props.totalTrucks,
          liveCount: props.liveCount,
        },
      } satisfies ClusterFeature
    }

    return feature as unknown as PointFeature
  })
}
