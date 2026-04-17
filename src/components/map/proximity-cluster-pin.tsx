'use client'

import { Marker } from 'react-map-gl/mapbox'

type ProximityClusterPinProps = {
  latitude: number
  longitude: number
  totalTrucks: number
  liveCount: number
  onClick: () => void
}

export function ProximityClusterPin({
  latitude,
  longitude,
  totalTrucks,
  liveCount,
  onClick,
}: ProximityClusterPinProps) {
  const hasLive = liveCount > 0

  // Scale size based on count (min 40px, max 56px)
  const size = Math.min(56, 40 + Math.floor(totalTrucks / 3) * 4)

  return (
    <Marker
      latitude={latitude}
      longitude={longitude}
      anchor="center"
      onClick={(e) => {
        e.originalEvent.stopPropagation()
        onClick()
      }}
    >
      <button
        style={{
          background: 'none',
          border: 'none',
          padding: 0,
          cursor: 'pointer',
        }}
        className="transition-transform hover:scale-110"
        aria-label={`${totalTrucks} trucks in this area`}
      >
        <div
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: hasLive
              ? 'linear-gradient(135deg, #5C6B4A 0%, #4A5A3A 100%)'
              : 'linear-gradient(135deg, #A86912 0%, #8B5A10 100%)',
            border: `3px solid ${hasLive ? '#3A4A2A' : '#6B4410'}`,
            boxShadow: hasLive
              ? '0 3px 12px rgba(92,107,74,0.4)'
              : '0 3px 12px rgba(168,105,18,0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontFamily: 'var(--font-dm-sans, system-ui, sans-serif)',
            position: 'relative',
          }}
        >
          {/* Truck count */}
          <span
            style={{
              color: '#F5F0E8',
              fontSize: size > 48 ? '20px' : '18px',
              fontWeight: 700,
              lineHeight: 1,
            }}
          >
            {totalTrucks}
          </span>

          {/* Live indicator dot */}
          {hasLive && (
            <span
              className="animate-pulse"
              style={{
                position: 'absolute',
                top: '-2px',
                right: '-2px',
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                background: '#F5F0E8',
                border: '2px solid #5C6B4A',
              }}
            />
          )}
        </div>
      </button>
    </Marker>
  )
}
