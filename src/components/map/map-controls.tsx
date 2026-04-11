'use client'

type FilterMode = 'live' | 'all'

type MapControlsProps = {
  filter: FilterMode
  onFilterChange: (filter: FilterMode) => void
  onLocateMe: () => void
  onFitTrucks: () => void
  onListView: () => void
  isListView: boolean
  locating: boolean
  hasTrucks: boolean
}

export function MapControls({
  filter,
  onFilterChange,
  onLocateMe,
  onFitTrucks,
  onListView,
  isListView,
  locating,
  hasTrucks,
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
  return (
    <div
      className="absolute flex flex-col gap-2"
      style={{
        top: '1rem',
        right: '1rem',
        zIndex: 10,
      }}
    >
      {/* Compass — only visible when rotated off north */}
      {Math.abs(bearing) > 1 && (
        <button
          onClick={onResetNorth}
          className="w-10 h-10 rounded-lg bg-cream border border-clay/30 text-charcoal shadow-md flex items-center justify-center hover:border-clay/50"
          aria-label="Reset to north"
        >
          <svg
            className="w-5 h-5"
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
          className="w-10 h-10 rounded-lg bg-cream border border-clay/30 text-charcoal shadow-md flex items-center justify-center hover:border-clay/50"
          aria-label="Fit all trucks in view"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
          </svg>
        </button>
      )}

      {/* Locate me */}
      <button
        onClick={onLocateMe}
        disabled={locating}
        className="w-10 h-10 rounded-lg bg-cream border border-clay/30 text-charcoal shadow-md flex items-center justify-center hover:border-clay/50 disabled:opacity-50"
        aria-label="Find my location"
      >
        {locating ? (
          <svg className="w-5 h-5 animate-spin" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
        ) : (
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        )}
      </button>
    </div>
  )
}
