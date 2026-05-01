import { useMemo, useRef } from 'react'
import Supercluster from 'supercluster'
import type { BBox } from 'geojson'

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
    // Aggregated data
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

type UseSuperclusterOptions = {
  points: VenueGroup[]
  bounds: BBox | null
  zoom: number
}

export function useSupercluster({
  points,
  bounds,
  zoom,
}: UseSuperclusterOptions) {
  const superclusterRef = useRef<Supercluster<PointProperties, ClusterProperties> | null>(null)

  // Convert venue groups to GeoJSON features
  const geoJsonPoints = useMemo(() => {
    return points.map((group) => ({
      type: 'Feature' as const,
      geometry: {
        type: 'Point' as const,
        coordinates: [group.lng, group.lat] as [number, number],
      },
      properties: {
        cluster: false as const,
        venueGroup: group,
      } as PointProperties,
    }))
  }, [points])

  // Create/update supercluster instance
  const supercluster = useMemo(() => {
    const instance = new Supercluster<PointProperties, ClusterProperties>({
      radius: 35,
      maxZoom: 14,
      minPoints: 2,
      // Aggregate properties when clustering
      map: (props) => ({
        totalTrucks: props.venueGroup.totalCount,
        liveCount: props.venueGroup.liveCount,
      }),
      reduce: (accumulated, props) => {
        accumulated.totalTrucks += props.totalTrucks
        accumulated.liveCount += props.liveCount
      },
    })

    // Load points
    instance.load(geoJsonPoints as GeoJSON.Feature<GeoJSON.Point, PointProperties>[])
    superclusterRef.current = instance

    return instance
  }, [geoJsonPoints])

  // Get clusters for current viewport
  const clusters = useMemo(() => {
    if (!bounds) return geoJsonPoints as ClusterOrPoint[]

    // Expand bounds significantly to catch points near edges
    // This fixes a Supercluster edge case where points on the boundary are excluded
    const lngBuffer = (bounds[2] - bounds[0]) * 0.1
    const latBuffer = (bounds[3] - bounds[1]) * 0.1
    const expandedBounds: BBox = [
      bounds[0] - lngBuffer,
      bounds[1] - latBuffer,
      bounds[2] + lngBuffer,
      bounds[3] + latBuffer,
    ]

    const rawClusters = supercluster.getClusters(expandedBounds, Math.floor(zoom))

    return rawClusters.map((cluster) => {
      if (cluster.properties.cluster) {
        return {
          type: 'Feature' as const,
          id: cluster.properties.cluster_id,
          geometry: cluster.geometry,
          properties: {
            cluster: true as const,
            cluster_id: cluster.properties.cluster_id,
            point_count: cluster.properties.point_count,
            point_count_abbreviated: cluster.properties.point_count_abbreviated,
            totalTrucks: cluster.properties.totalTrucks,
            liveCount: cluster.properties.liveCount,
          },
        } as ClusterFeature
      }

      return cluster as unknown as PointFeature
    })
  }, [bounds, zoom, supercluster, geoJsonPoints])

  // Get expansion zoom for a cluster
  const getClusterExpansionZoom = (clusterId: number): number => {
    return superclusterRef.current?.getClusterExpansionZoom(clusterId) ?? zoom + 2
  }

  // Get leaves (original points) of a cluster
  const getClusterLeaves = (clusterId: number, limit = Infinity, offset = 0) => {
    return superclusterRef.current?.getLeaves(clusterId, limit, offset) ?? []
  }

  return {
    clusters,
    supercluster: superclusterRef.current,
    getClusterExpansionZoom,
    getClusterLeaves,
  }
}
