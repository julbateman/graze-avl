'use client'

import { Marker } from 'react-map-gl/mapbox'
import type { SessionWithDetails } from '@/hooks/use-truck-sessions'

type TruckPinProps = {
  session: SessionWithDetails
  onClick: () => void
}

const TRUCK_PATH = "M 1356.902344 829.359375 L 1291.410156 596.359375 C 1281.90625 562.546875 1251.933594 539.824219 1216.828125 539.824219 L 960.058594 539.824219 L 960.058594 410.734375 C 960.058594 389.324219 942.648438 371.902344 921.25 371.902344 L 176.257812 371.902344 C 154.859375 371.902344 137.453125 389.324219 137.453125 410.734375 L 137.453125 985.175781 C 137.453125 1006.589844 154.859375 1024.007812 176.257812 1024.007812 L 269.828125 1024.007812 C 276.332031 1082.589844 326.097656 1128.304688 386.351562 1128.304688 C 446.605469 1128.304688 496.367188 1082.589844 502.871094 1024.007812 L 996.777344 1024.007812 C 1003.28125 1082.589844 1053.042969 1128.304688 1113.300781 1128.304688 C 1173.554688 1128.304688 1223.316406 1082.589844 1229.820312 1024.007812 L 1323.394531 1024.007812 C 1344.792969 1024.007812 1362.203125 1006.589844 1362.203125 985.175781 L 1362.203125 867.804688 C 1362.203125 854.261719 1360.566406 842.402344 1356.902344 829.359375 Z"

function TruckIcon({ fill, stroke }: { fill: string; stroke?: string }) {
  return (
    <svg width="16" height="11" viewBox="137 371 1226 758" style={{ flexShrink: 0 }}>
      <path
        d={TRUCK_PATH}
        fill={fill}
        stroke={stroke}
        strokeWidth={stroke ? 60 : 0}
      />
    </svg>
  )
}

export function TruckPin({ session, onClick }: TruckPinProps) {
  const { truck, venue, status, starts_at } = session

  if (!venue?.lat || !venue?.lng) return null

  const isLive = status === 'live'
  const isScheduled = status === 'scheduled'
  const name = truck.name.length > 14 ? truck.name.slice(0, 13) + '…' : truck.name

  // Format start time for scheduled sessions
  const startTime = isScheduled
    ? new Date(starts_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : null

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
        style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}
        className={`flex flex-col items-center transition-transform hover:scale-105 ${isLive ? 'z-20 scale-105' : 'z-10'}`}
        aria-label={`${truck.name} - ${status}`}
      >
        {/* Pill */}
        <div style={{
          display: 'inline-flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '1px',
          padding: isScheduled ? '4px 9px 3px 9px' : '4px 9px 4px 6px',
          borderRadius: '12px',
          fontFamily: 'var(--font-dm-sans, system-ui, sans-serif)',
          fontSize: '11px',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          lineHeight: '1.2',
          background: isLive ? '#5C6B4A' : '#E8E4DD',
          color: isLive ? '#F5F0E8' : '#6B6560',
          border: `1.5px solid ${isLive ? '#4A5A3A' : '#D0C9C0'}`,
          boxShadow: isLive ? '0 2px 8px rgba(92,107,74,0.3)' : '0 1px 3px rgba(40,37,32,0.08)',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            {isLive && (
              <span
                className="animate-pulse"
                style={{
                  width: '6px',
                  height: '6px',
                  borderRadius: '50%',
                  background: '#F5F0E8',
                  flexShrink: 0,
                }}
              />
            )}
            <TruckIcon fill={isLive ? '#F5F0E8' : '#8C8580'} />
            {name}
          </div>
          {isScheduled && startTime && (
            <div style={{
              fontSize: '9px',
              fontWeight: 500,
              color: '#8C8580',
              marginTop: '1px',
            }}>
              Opens {startTime}
            </div>
          )}
        </div>
        {/* Pointer */}
        <div style={{
          width: 0, height: 0, marginTop: '-1px',
          borderLeft: '5px solid transparent',
          borderRight: '5px solid transparent',
          borderTop: `6px solid ${isLive ? '#5C6B4A' : '#D0C9C0'}`,
        }} />
      </button>
    </Marker>
  )
}
