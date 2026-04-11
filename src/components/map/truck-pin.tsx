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
            padding: isLive ? '5px 10px 5px 8px' : '4px 9px 4px 7px',
            borderRadius: '20px',
            fontFamily: 'var(--font-dm-sans, system-ui, sans-serif)',
            fontSize: isLive ? '12px' : '11px',
            fontWeight: 600,
            whiteSpace: 'normal',
            wordBreak: 'break-word',
            maxWidth: '128px',
            textAlign: 'center',
            lineHeight: '1.2',
            letterSpacing: '0.01em',
            // Live = solid amber fill; Scheduled/Closed = cream with clay border
            background: isLive ? '#F5F0E8' : '#F5F0E8',
            color: isLive ? '#282520' : isScheduled ? '#282520' : '#8C7B65',
            border: `1.5px solid ${
              isLive ? '#5C6B4A' : isScheduled ? '#8C7B65' : '#C4BDB4'
            }`,
            boxShadow: isLive
              ? '0 2px 8px rgba(92,107,74,0.25)'
              : '0 1px 4px rgba(40,37,32,0.12)',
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
            borderTop: `7px solid ${
              isLive ? '#5C6B4A' : isScheduled ? '#8C7B65' : '#C4BDB4'
            }`,
          }}
        />
      </button>
    </Marker>
  )
}
