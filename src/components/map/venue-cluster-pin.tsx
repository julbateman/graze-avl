'use client'

import { Marker } from 'react-map-gl/mapbox'
import type { SessionWithDetails } from '@/hooks/use-truck-sessions'
import type { Venue } from '@/types/database'

type VenueClusterPinProps = {
  venue: Venue
  sessions: SessionWithDetails[]
  onClick: () => void
}

// Location/venue pin icon
const LOCATION_PATH = "M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"

export function VenueClusterPin({ venue, sessions, onClick }: VenueClusterPinProps) {
  if (!venue.lat || !venue.lng) return null

  const liveCount = sessions.filter((s) => s.status === 'live').length
  const scheduledCount = sessions.filter((s) => s.status === 'scheduled').length
  const isAnyLive = liveCount > 0
  const count = sessions.length
  const name = venue.name.length > 12 ? venue.name.slice(0, 11) + '…' : venue.name

  // Build status label
  let statusLabel = ''
  if (liveCount > 0 && scheduledCount > 0) {
    statusLabel = `${liveCount} live · ${scheduledCount} later`
  } else if (scheduledCount > 0) {
    statusLabel = `${scheduledCount} scheduled`
  }

  return (
    <Marker
      latitude={Number(venue.lat)}
      longitude={Number(venue.lng)}
      anchor="bottom"
      onClick={(e) => {
        e.originalEvent.stopPropagation()
        onClick()
      }}
    >
      <button
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', position: 'relative' }}
        className={`flex flex-col items-center transition-transform hover:scale-105 ${isAnyLive ? 'z-20 scale-105' : 'z-10'}`}
        aria-label={`${venue.name} — ${count} trucks`}
      >
        {/* Count badge */}
        <div
          className={isAnyLive ? 'animate-pulse' : ''}
          style={{
            position: 'absolute', top: '-8px', right: '-8px', zIndex: 2,
            width: '18px', height: '18px', borderRadius: '50%',
            background: isAnyLive ? '#5C6B4A' : '#A86912',
            color: '#F5F0E8',
            fontSize: '10px', fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-dm-sans, system-ui, sans-serif)',
            border: '2px solid #F5F0E8',
          }}>
          {count}
        </div>

        {/* Stacked effect - background pill */}
        <div style={{
          position: 'absolute',
          top: '3px',
          left: '3px',
          right: '-3px',
          bottom: '3px',
          borderRadius: '12px',
          background: isAnyLive ? '#4A5A3A' : '#D0C9C0',
          opacity: 0.6,
          zIndex: -1,
        }} />

        {/* Pill */}
        <div style={{
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1px',
          padding: statusLabel ? '4px 9px 3px 9px' : '4px 9px 4px 6px',
          borderRadius: '12px',
          fontFamily: 'var(--font-dm-sans, system-ui, sans-serif)',
          fontSize: '11px',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          lineHeight: '1.2',
          background: isAnyLive ? '#5C6B4A' : '#E8E4DD',
          color: isAnyLive ? '#F5F0E8' : '#6B6560',
          border: `1.5px solid ${isAnyLive ? '#4A5A3A' : '#D0C9C0'}`,
          boxShadow: isAnyLive ? '0 2px 8px rgba(92,107,74,0.3)' : '0 1px 3px rgba(40,37,32,0.08)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <svg width="12" height="12" viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
              <path d={LOCATION_PATH} fill={isAnyLive ? '#F5F0E8' : '#8C8580'} />
            </svg>
            {name}
          </div>
          {statusLabel && (
            <div style={{
              fontSize: '9px',
              fontWeight: 500,
              color: isAnyLive ? 'rgba(245,240,232,0.8)' : '#8C8580',
              marginTop: '1px',
            }}>
              {statusLabel}
            </div>
          )}
        </div>

        {/* Pointer */}
        <div style={{
          width: 0, height: 0, marginTop: '-1px',
          borderLeft: '5px solid transparent',
          borderRight: '5px solid transparent',
          borderTop: `6px solid ${isAnyLive ? '#5C6B4A' : '#D0C9C0'}`,
        }} />
      </button>
    </Marker>
  )
}
