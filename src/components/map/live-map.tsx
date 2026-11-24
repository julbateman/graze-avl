'use client'

import { useState, useCallback, useRef, useEffect, useMemo } from 'react'
import Map, { type MapRef } from 'react-map-gl/mapbox'
import type { BBox } from 'geojson'
import 'mapbox-gl/dist/mapbox-gl.css'

import { TruckPin } from './truck-pin'
import { TruckDrawer } from './truck-drawer'
import { VenueClusterPin } from './venue-cluster-pin'
import { VenueClusterDrawer } from './venue-cluster-drawer'
import { ProximityClusterPin } from './proximity-cluster-pin'
import { MapControls, MapFloatingControls } from './map-controls'
import { useTruckSessions, type SessionWithDetails } from '@/hooks/use-truck-sessions'
import { useUserLocation } from '@/hooks/use-user-location'
import { useSupercluster } from '@/hooks/use-supercluster'
import { groupSessionsByVenue } from '@/lib/map/venue-groups'
import { TruckIcon } from '@/components/icons/truck-icon'

// Asheville, NC
const DEFAULT_CENTER = {
  latitude: 35.5951,
  longitude: -82.5515,
}
const DEFAULT_ZOOM = 13

type FilterMode = 'live' | 'all'

type LiveMapProps = {
  userId?: string
}

export function LiveMap({ userId }: LiveMapProps) {
  const mapRef = useRef<MapRef>(null)
  const [filter, setFilter] = useState<FilterMode>('all')
  const [hasAutoFit, setHasAutoFit] = useState(false)
  const handleFilterChange = useCallback((f: FilterMode) => {
    setFilter(f)
    setHasAutoFit(false)
  }, [])
  const [isListView, setIsListView] = useState(false)
  const [selectedSession, setSelectedSession] = useState<SessionWithDetails | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [clusterVenueId, setClusterVenueId] = useState<string | null>(null)
  const [clusterDrawerOpen, setClusterDrawerOpen] = useState(false)

  const [bearing, setBearing] = useState(0)
  const [mapBounds, setMapBounds] = useState<BBox | null>(null)
  const [mapZoom, setMapZoom] = useState(DEFAULT_ZOOM)

  const { sessions, loading, error } = useTruckSessions(filter)
  const { location, loading: locating, requestLocation } = useUserLocation()

  // Filter sessions based on current filter mode
  //
  // Memoized so the venue grouping and the cluster index below only rebuild
  // when the session data changes, not on every render (drawer open, bearing
  // change, etc.). Previously the grouping was a fresh object each render,
  // which invalidated every useMemo downstream and rebuilt Supercluster.
  const filteredSessions = useMemo(
    () => (filter === 'live' ? sessions.filter((s) => s.status === 'live') : sessions),
    [sessions, filter]
  )

  // Auto-fit to pins on first load once sessions arrive
  useEffect(() => {
    if (hasAutoFit || loading || filteredSessions.length === 0 || !mapRef.current) return

    const coords = filteredSessions
      .filter((s) => s.venue?.lat && s.venue?.lng)
      .map((s) => ([Number(s.venue!.lng), Number(s.venue!.lat)] as [number, number]))

    if (coords.length === 0) return

    if (coords.length === 1) {
      mapRef.current.flyTo({ center: coords[0], zoom: 15, duration: 600 })
    } else {
      const lngs = coords.map(([lng]) => lng)
      const lats = coords.map(([, lat]) => lat)
      mapRef.current.fitBounds(
        [[Math.min(...lngs), Math.min(...lats)], [Math.max(...lngs), Math.max(...lats)]],
        { padding: 80, maxZoom: 15, duration: 600 }
      )
    }

    setHasAutoFit(true)
  }, [filteredSessions, loading, hasAutoFit])

  // Counted from the same sessions as the pins, so the strip and the map can
  // never disagree, and it updates in real time with them.
  const liveCount = useMemo(() => sessions.filter((s) => s.status === 'live').length, [sessions])

  // Full session rows per venue, for the venue drawer.
  const sessionsByVenue = useMemo(() => {
    const byVenue: Record<string, SessionWithDetails[]> = {}
    for (const session of filteredSessions) {
      const key = session.venue?.id ?? `no-venue-${session.id}`
      ;(byVenue[key] ??= []).push(session)
    }
    return byVenue
  }, [filteredSessions])

  // One pin per venue, in the shape Supercluster consumes.
  const venueGroups = useMemo(() => groupSessionsByVenue(filteredSessions), [filteredSessions])

  // Use Supercluster for proximity clustering
  const { clusters, getClusterExpansionZoom } = useSupercluster({
    points: venueGroups,
    bounds: mapBounds,
    zoom: mapZoom,
  })

  const clusterVenue = clusterVenueId
    ? filteredSessions.find((s) => s.venue?.id === clusterVenueId)?.venue ?? null
    : null
  const clusterSessions = clusterVenueId
    ? (sessionsByVenue[clusterVenueId] ?? [])
    : []

  const handleClusterClick = useCallback((venueId: string) => {
    setClusterVenueId(venueId)
    setClusterDrawerOpen(true)
  }, [])

  const handleCloseClusterDrawer = useCallback(() => {
    setClusterDrawerOpen(false)
    setTimeout(() => setClusterVenueId(null), 300)
  }, [])

  // Handle proximity cluster click — zoom to expand
  const handleProximityClusterClick = useCallback((clusterId: number, lat: number, lng: number) => {
    if (!mapRef.current) return
    const expansionZoom = getClusterExpansionZoom(clusterId)
    mapRef.current.flyTo({
      center: [lng, lat],
      zoom: Math.min(expansionZoom + 1.5, 17),
      duration: 500,
    })
  }, [getClusterExpansionZoom])

  const handleFitTrucks = useCallback(() => {
    if (!mapRef.current || filteredSessions.length === 0) return

    const coords = filteredSessions
      .filter((s) => s.venue?.lat && s.venue?.lng)
      .map((s) => ([
        Number(s.venue!.lng),
        Number(s.venue!.lat),
      ] as [number, number]))

    if (coords.length === 0) return

    if (coords.length === 1) {
      mapRef.current.flyTo({ center: coords[0], zoom: 15, duration: 800 })
      return
    }

    const lngs = coords.map(([lng]) => lng)
    const lats = coords.map(([, lat]) => lat)
    const bounds: [[number, number], [number, number]] = [
      [Math.min(...lngs), Math.min(...lats)],
      [Math.max(...lngs), Math.max(...lats)],
    ]

    mapRef.current.fitBounds(bounds, { padding: 80, maxZoom: 15, duration: 800 })
  }, [filteredSessions])

  const handleLocateMe = useCallback(() => {
    requestLocation()
    if (location && mapRef.current) {
      mapRef.current.flyTo({
        center: [location.longitude, location.latitude],
        zoom: 14,
        duration: 1000,
      })
    }
  }, [location, requestLocation])

  const handleResetNorth = useCallback(() => {
    if (!mapRef.current) return
    mapRef.current.easeTo({ bearing: 0, duration: 300 })
  }, [])

  const handlePinClick = useCallback((session: SessionWithDetails) => {
    setSelectedSession(session)
    setDrawerOpen(true)
  }, [])

  const handleCloseDrawer = useCallback(() => {
    setDrawerOpen(false)
    setTimeout(() => setSelectedSession(null), 300) // Clear after animation
  }, [])

  if (isListView) {
    return (
      <div className="flex-1 flex flex-col">
        <LiveCountStrip count={liveCount} />

        {/* Controls */}
        <div className="px-4 pt-3 pb-3 border-b border-clay/20 bg-cream" style={{ paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))' }}>
          <MapControls
            filter={filter}
            onFilterChange={handleFilterChange}
            onListView={() => setIsListView(false)}
            isListView={isListView}
          />
        </div>

        {/* List */}
        <div className="flex-1 overflow-y-auto bg-fern/5 p-4">
          {loading ? (
            <div className="text-center py-8 text-clay">Loading trucks...</div>
          ) : filteredSessions.length === 0 ? (
            <EmptyState filter={filter} />
          ) : (
            <div className="space-y-3">
              {filteredSessions.map((session) => (
                <TruckCard
                  key={session.id}
                  session={session}
                  onClick={() => handlePinClick(session)}
                />
              ))}
            </div>
          )}
        </div>

        <TruckDrawer
          session={selectedSession}
          isOpen={drawerOpen}
          onClose={handleCloseDrawer}
          userId={userId}
        />
      </div>
    )
  }

  return (
    <div className="flex-1 flex flex-col relative">
      <LiveCountStrip count={liveCount} />

      {/* Map */}
      <div className="flex-1 relative">
        <Map
          ref={mapRef}
          mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
          initialViewState={{
            ...DEFAULT_CENTER,
            zoom: DEFAULT_ZOOM,
          }}
          style={{ width: '100%', height: '100%' }}
          mapStyle="mapbox://styles/julbateman/cmnudmdsw007701s7gr9n7905"
          onRotate={(e) => setBearing(e.viewState.bearing)}
          onMove={(e) => {
            const bounds = e.target.getBounds()
            if (bounds) {
              setMapBounds([
                bounds.getWest(),
                bounds.getSouth(),
                bounds.getEast(),
                bounds.getNorth(),
              ])
            }
            setMapZoom(e.viewState.zoom)
          }}
          onLoad={(e) => {
            const bounds = e.target.getBounds()
            if (bounds) {
              setMapBounds([
                bounds.getWest(),
                bounds.getSouth(),
                bounds.getEast(),
                bounds.getNorth(),
              ])
            }
          }}
          onClick={() => handleCloseDrawer()}
        >
          {/* Truck pins — with proximity clustering */}
          {clusters.map((cluster) => {
            const [lng, lat] = cluster.geometry.coordinates
            const props = cluster.properties

            // Proximity cluster (multiple venue groups nearby)
            if (props.cluster === true) {
              const { cluster_id, totalTrucks, liveCount } = props
              return (
                <ProximityClusterPin
                  key={`cluster-${cluster_id}`}
                  latitude={lat}
                  longitude={lng}
                  totalTrucks={totalTrucks}
                  liveCount={liveCount}
                  onClick={() => handleProximityClusterClick(cluster_id, lat, lng)}
                />
              )
            }

            // Individual venue group (not clustered with others)
            const venueGroup = props.venueGroup
            const venueSessions = sessionsByVenue[venueGroup.venueId] ?? []

            if (venueSessions.length === 0) return null

            // Single truck at venue
            if (venueSessions.length === 1) {
              return (
                <TruckPin
                  key={venueSessions[0].id}
                  session={venueSessions[0]}
                  onClick={() => handlePinClick(venueSessions[0])}
                />
              )
            }

            // Multiple trucks at same venue
            const venue = venueSessions[0].venue
            if (!venue) return null

            return (
              <VenueClusterPin
                key={venueGroup.venueId}
                venue={venue}
                sessions={venueSessions}
                onClick={() => handleClusterClick(venue.id)}
              />
            )
          })}
        </Map>

        {/* Floating map controls — bottom right */}
        <MapFloatingControls
          onLocateMe={handleLocateMe}
          onFitTrucks={handleFitTrucks}
          onResetNorth={handleResetNorth}
          bearing={bearing}
          locating={locating}
          hasTrucks={filteredSessions.length > 0}
        />

        {/* Loading overlay */}
        {loading && (
          <div className="absolute inset-0 bg-cream/50 flex items-center justify-center">
            <div className="text-clay">Loading trucks...</div>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="absolute top-4 left-4 right-4 bg-rust/10 text-rust px-4 py-2 rounded-lg text-sm">
            Unable to load trucks. Please try again.
          </div>
        )}

        {/* Empty state overlay */}
        {!loading && filteredSessions.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="bg-cream/95 rounded-xl p-6 max-w-xs text-center shadow-lg pointer-events-auto">
              <EmptyState filter={filter} />
            </div>
          </div>
        )}
      </div>

      {/* Bottom bar — filter + list toggle + suggest link */}
      <div style={{
        padding: '12px 16px',
        paddingBottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
        borderTop: '1px solid rgba(140,123,101,0.2)',
        background: '#F5F0E8',
        flexShrink: 0,
      }}>
        <MapControls
          filter={filter}
          onFilterChange={handleFilterChange}
          onListView={() => setIsListView(true)}
          isListView={isListView}
        />
        <div className="mt-2 text-center">
          <a
            href="/suggest"
            className="text-xs text-clay hover:text-amber underline underline-offset-2 transition-colors"
          >
            Got a favorite we&apos;re missing? Put it on the map
          </a>
        </div>
      </div>

      {/* Truck drawer */}
      <TruckDrawer
        session={selectedSession}
        isOpen={drawerOpen}
        onClose={handleCloseDrawer}
        userId={userId}
      />

      {/* Venue cluster drawer */}
      <VenueClusterDrawer
        venue={clusterVenue}
        sessions={clusterSessions}
        isOpen={clusterDrawerOpen}
        onClose={handleCloseClusterDrawer}
        onSelectSession={(session) => {
          handlePinClick(session)
        }}
      />
    </div>
  )
}

function LiveCountStrip({ count }: { count: number }) {
  if (count === 0) return null
  return (
    <div
      role="status"
      className="flex items-center justify-center gap-1.5 py-1.5 bg-sage/10 border-b border-sage/20"
    >
      <span className="w-1.5 h-1.5 bg-sage rounded-full animate-pulse" aria-hidden="true" />
      <span className="text-xs font-semibold text-sage">
        {count} {count === 1 ? 'truck' : 'trucks'} live now
      </span>
    </div>
  )
}

function EmptyState({ filter }: { filter: FilterMode }) {
  if (filter === 'live') {
    return (
      <>
        <h3 className="font-semibold text-charcoal">Nothing live right now</h3>
        <p className="mt-1 text-sm text-clay">
          Check back soon or browse what&apos;s coming today
        </p>
      </>
    )
  }

  return (
    <>
      <h3 className="font-semibold text-charcoal">Looks like a quiet day</h3>
      <p className="mt-1 text-sm text-clay">
        Follow your favorite trucks to get notified when they go live
      </p>
    </>
  )
}

function TruckCard({
  session,
  onClick,
}: {
  session: SessionWithDetails
  onClick: () => void
}) {
  const { truck, venue, status, ends_at } = session
  const endTime = new Date(ends_at).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })

  return (
    <button
      onClick={onClick}
      className="w-full bg-cream rounded-lg border border-clay/20 p-4 text-left hover:border-clay/40 transition-colors"
    >
      <div className="flex items-start gap-3">
        {/* Photo */}
        <div className="w-14 h-14 rounded-lg bg-fern/20 flex-shrink-0 overflow-hidden">
          {truck.photo_url ? (
            <img
              src={truck.photo_url}
              alt={truck.name}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-clay">
              <TruckIcon size="md" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="font-semibold text-charcoal truncate">{truck.name}</h3>
            {status === 'live' && (
              <span className="flex items-center gap-1 text-xs font-semibold text-sage">
                <span className="w-1.5 h-1.5 bg-sage rounded-full animate-pulse" />
                Live
              </span>
            )}
          </div>

          {truck.cuisine_type && (
            <p className="text-sm text-clay">{truck.cuisine_type}</p>
          )}

          <div className="mt-1 flex items-center gap-2 text-sm">
            {venue && <span className="text-charcoal">{venue.name}</span>}
            <span className="text-clay">·</span>
            <span className="text-clay">
              {status === 'live' ? `until ${endTime}` : `${endTime}`}
            </span>
          </div>
        </div>

        {/* Recommend count */}
        <div className="text-right">
          <div className="text-sm font-semibold text-amber">
            {truck.recommend_count}
          </div>
          <div className="text-xs text-clay">recs</div>
        </div>
      </div>
    </button>
  )
}
