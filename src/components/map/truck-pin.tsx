'use client'

import { Marker } from 'react-map-gl/mapbox'
import type { SessionWithDetails } from '@/hooks/use-truck-sessions'

type TruckPinProps = {
  session: SessionWithDetails
  onClick: () => void
}

export function TruckPin({ session, onClick }: TruckPinProps) {
  const { truck, venue, status } = session

  if (!venue?.lat || !venue?.lng) return null

  const isLive = status === 'live'
  const isScheduled = status === 'scheduled'
  const isClosed = status === 'closed'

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
        style={{ opacity: isClosed ? 0.5 : 1 }}
        className={`relative flex flex-col items-center transition-transform hover:scale-105 ${
          isLive ? 'z-20 scale-105' : 'z-10'
        }`}
        aria-label={`${truck.name} - ${status}`}
      >
        {/* Pill */}
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            padding: isLive ? '4px 8px 4px 7px' : '3px 8px 3px 6px',
            borderRadius: '20px',
            fontFamily: 'var(--font-dm-sans, system-ui, sans-serif)',
            fontSize: '11px',
            fontWeight: 600,
            whiteSpace: 'normal',
            wordBreak: 'break-word',
            maxWidth: '160px',
            textAlign: 'center',
            lineHeight: '1.2',
            letterSpacing: '0.01em',
            background: '#F5F0E8',
            color: isLive ? '#282520' : isScheduled ? '#4A4744' : '#8C7B65',
            border: `1px solid ${
              isLive ? '#5C6B4A' : isScheduled ? '#A89E94' : '#C4BDB4'
            }`,
            boxShadow: isLive
              ? '0 1px 6px rgba(92,107,74,0.2)'
              : '0 1px 3px rgba(40,37,32,0.08)',
          }}
        >
          {/* Status dot */}
          <span
            style={{
              width: isLive ? '7px' : '6px',
              height: isLive ? '7px' : '6px',
              borderRadius: '50%',
              flexShrink: 0,
              background: isLive ? '#5C6B4A' : isScheduled ? '#8C7B65' : '#C4BDB4',
            }}
            className={isLive ? 'animate-pulse' : undefined}
          />
          {truck.name}
        </div>

        {/* Pointer triangle */}
        <div
          style={{
            width: 0,
            height: 0,
            marginTop: '-1px',
            borderLeft: '5px solid transparent',
            borderRight: '5px solid transparent',
            borderTop: `6px solid ${
              isLive ? '#5C6B4A' : isScheduled ? '#A89E94' : '#C4BDB4'
            }`,
          }}
        />
      </button>
    </Marker>
  )
}
