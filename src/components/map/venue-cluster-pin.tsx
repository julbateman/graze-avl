'use client'

import { Marker } from 'react-map-gl/mapbox'
import type { SessionWithDetails } from '@/hooks/use-truck-sessions'
import type { Venue } from '@/types/database'

type VenueClusterPinProps = {
  venue: Venue
  sessions: SessionWithDetails[]
  onClick: () => void
}

const TRUCK_PATH = "M 1356.902344 829.359375 L 1291.410156 596.359375 C 1281.90625 562.546875 1251.933594 539.824219 1216.828125 539.824219 L 960.058594 539.824219 L 960.058594 410.734375 C 960.058594 389.324219 942.648438 371.902344 921.25 371.902344 L 176.257812 371.902344 C 154.859375 371.902344 137.453125 389.324219 137.453125 410.734375 L 137.453125 985.175781 C 137.453125 1006.589844 154.859375 1024.007812 176.257812 1024.007812 L 269.828125 1024.007812 C 276.332031 1082.589844 326.097656 1128.304688 386.351562 1128.304688 C 446.605469 1128.304688 496.367188 1082.589844 502.871094 1024.007812 L 996.777344 1024.007812 C 1003.28125 1082.589844 1053.042969 1128.304688 1113.300781 1128.304688 C 1173.554688 1128.304688 1223.316406 1082.589844 1229.820312 1024.007812 L 1323.394531 1024.007812 C 1344.792969 1024.007812 1362.203125 1006.589844 1362.203125 985.175781 L 1362.203125 867.804688 C 1362.203125 854.261719 1360.566406 842.402344 1356.902344 829.359375 Z"

export function VenueClusterPin({ venue, sessions, onClick }: VenueClusterPinProps) {
  if (!venue.lat || !venue.lng) return null

  const isAnyLive = sessions.some((s) => s.status === 'live')
  const count = sessions.length
  const name = venue.name.length > 12 ? venue.name.slice(0, 11) + '…' : venue.name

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
        <div style={{
          position: 'absolute', top: '-8px', right: '-8px', zIndex: 1,
          width: '16px', height: '16px', borderRadius: '50%',
          background: '#A86912', color: '#F5F0E8',
          fontSize: '9px', fontWeight: 700,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontFamily: 'var(--font-dm-sans, system-ui, sans-serif)',
        }}>
          {count}
        </div>

        {/* Pill */}
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          padding: '4px 9px 4px 6px',
          borderRadius: '20px',
          fontFamily: 'var(--font-dm-sans, system-ui, sans-serif)',
          fontSize: '11px',
          fontWeight: 600,
          whiteSpace: 'nowrap',
          lineHeight: '1.2',
          background: '#F5F0E8',
          color: isAnyLive ? '#282520' : '#6B6560',
          border: `1.5px solid ${isAnyLive ? '#5C6B4A' : '#A89E94'}`,
          boxShadow: isAnyLive ? '0 1px 6px rgba(92,107,74,0.2)' : '0 1px 3px rgba(40,37,32,0.08)',
        }}>
          <svg width="16" height="11" viewBox="137 371 1226 758" style={{ flexShrink: 0 }}>
            <path d={TRUCK_PATH} fill={isAnyLive ? '#5C6B4A' : '#A89E94'} />
          </svg>
          {name}
        </div>

        {/* Pointer */}
        <div style={{
          width: 0, height: 0, marginTop: '-1px',
          borderLeft: '5px solid transparent',
          borderRight: '5px solid transparent',
          borderTop: `6px solid ${isAnyLive ? '#5C6B4A' : '#A89E94'}`,
        }} />
      </button>
    </Marker>
  )
}
