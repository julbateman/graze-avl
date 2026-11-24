import { useCallback, useMemo } from 'react'
import type { BBox } from 'geojson'
import {
  createVenueClusterIndex,
  getVisibleClusters,
  toPointFeatures,
  type VenueGroup,
} from '@/lib/map/clustering'

export type {
  VenueGroup,
  ClusterFeature,
  PointFeature,
  ClusterOrPoint,
} from '@/lib/map/clustering'

type UseSuperclusterOptions = {
  points: VenueGroup[]
  bounds: BBox | null
  zoom: number
}

/**
 * Memoizes the cluster index on the venue list, and the visible clusters on
 * the viewport. Panning re-queries the index; it never rebuilds it.
 */
export function useSupercluster({ points, bounds, zoom }: UseSuperclusterOptions) {
  const features = useMemo(() => toPointFeatures(points), [points])
  const index = useMemo(() => createVenueClusterIndex(features), [features])

  const clusters = useMemo(
    () => getVisibleClusters(index, features, bounds, zoom),
    [index, features, bounds, zoom]
  )

  const getClusterExpansionZoom = useCallback(
    (clusterId: number): number => {
      try {
        return index.getClusterExpansionZoom(clusterId)
      } catch {
        // The cluster id came from an index that has since been rebuilt.
        return zoom + 2
      }
    },
    [index, zoom]
  )

  const getClusterLeaves = useCallback(
    (clusterId: number, limit = Infinity, offset = 0) => index.getLeaves(clusterId, limit, offset),
    [index]
  )

  return {
    clusters,
    supercluster: index,
    getClusterExpansionZoom,
    getClusterLeaves,
  }
}
