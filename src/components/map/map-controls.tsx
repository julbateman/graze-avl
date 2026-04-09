'use client'

type FilterMode = 'live' | 'all'

type MapControlsProps = {
  filter: FilterMode
  onFilterChange: (filter: FilterMode) => void
  onLocateMe: () => void
  onListView: () => void
  isListView: boolean
  locating: boolean
}

export function MapControls({
  filter,
  onFilterChange,
  onLocateMe,
  onListView,
  isListView,
  locating,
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

      {/* Right side controls */}
      <div className="flex items-center gap-2">
        {/* Locate me button */}
        <button
          onClick={onLocateMe}
          disabled={locating}
          className="p-2 rounded-lg bg-cream border border-clay/30 text-charcoal hover:border-clay/50 disabled:opacity-50"
          aria-label="Find my location"
        >
          {locating ? (
            <svg
              className="w-5 h-5 animate-spin"
              fill="none"
              viewBox="0 0 24 24"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
          ) : (
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
              />
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
              />
            </svg>
          )}
        </button>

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
    </div>
  )
}
