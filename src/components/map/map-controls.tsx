'use client'

type FilterMode = 'live' | 'all'

type MapControlsProps = {
  filter: FilterMode
  onFilterChange: (filter: FilterMode) => void
  onListView: () => void
  isListView: boolean
}

export function MapControls({
  filter,
  onFilterChange,
  onListView,
  isListView,
}: MapControlsProps) {
  return (
    <div className="flex items-center justify-between">
      {/* Filter toggle */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => onFilterChange('live')}
          className={`
            px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors
            ${
              filter === 'live'
                ? 'bg-amber text-cream'
                : 'bg-cream border border-clay/30 text-clay hover:border-clay/50'
            }
          `}
        >
          Live now
        </button>
        <button
          onClick={() => onFilterChange('all')}
          className={`
            px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors
            ${
              filter === 'all'
                ? 'bg-amber text-cream'
                : 'bg-cream border border-clay/30 text-clay hover:border-clay/50'
            }
          `}
        >
          All today
        </button>
      </div>

      {/* List view toggle */}
      <button
        onClick={onListView}
        className={`
          px-3 py-1.5 rounded-lg text-sm font-semibold transition-colors
          ${
            isListView
              ? 'bg-charcoal text-cream'
              : 'bg-cream border border-clay/30 text-clay hover:border-clay/50'
          }
        `}
      >
        {isListView ? 'Map' : 'List'}
      </button>
    </div>
  )
}

// Floating map buttons — rendered directly on the map canvas
export function MapFloatingControls({
  onLocateMe,
  onFitTrucks,
  onResetNorth,
  bearing,
  locating,
  hasTrucks,
}: {
  onLocateMe: () => void
  onFitTrucks: () => void
  onResetNorth: () => void
  bearing: number
  locating: boolean
  hasTrucks: boolean
}) {
  const btnStyle: React.CSSProperties = {
    width: '40px',
    height: '40px',
    borderRadius: '8px',
    background: '#F5F0E8',
    border: '1px solid rgba(140,123,101,0.3)',
    color: '#282520',
    boxShadow: '0 1px 4px rgba(40,37,32,0.15)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    flexShrink: 0,
  }

  return (
    <div
      style={{
        position: 'absolute',
        top: '1rem',
        right: '1rem',
        zIndex: 10,
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
      }}
    >
      {/* Compass — only visible when rotated off north */}
      {Math.abs(bearing) > 1 && (
        <button
          onClick={onResetNorth}
          style={btnStyle}
          aria-label="Reset to north"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            fill="none"
            style={{ transform: `rotate(${-bearing}deg)`, transition: 'transform 0.1s' }}
          >
            <polygon points="10,2 12.5,10 10,8.5 7.5,10" fill="#8B4A2E" />
            <polygon points="10,18 12.5,10 10,11.5 7.5,10" fill="#8C7B65" />
          </svg>
        </button>
      )}

      {/* Fit trucks */}
      {hasTrucks && (
        <button
          onClick={onFitTrucks}
          style={btnStyle}
          aria-label="Fit all trucks in view"
        >
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#282520" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        </button>
      )}

      {/* Locate me */}
      <button
        onClick={onLocateMe}
        disabled={locating}
        style={{ ...btnStyle, opacity: locating ? 0.5 : 1 }}
        aria-label="Find my location"
      >
        {locating ? (
          <svg width="20" height="20" className="animate-spin" fill="none" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" stroke="#282520" strokeWidth="4" strokeOpacity="0.25" />
            <path fill="#282520" fillOpacity="0.75" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        ) : (
          <svg width="20" height="20" fill="none" viewBox="0 0 24 24" stroke="#282520" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        )}
      </button>
    </div>
  )
}
