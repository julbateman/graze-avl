'use client'

import type { SessionWithDetails } from '@/hooks/use-truck-sessions'
import type { Venue } from '@/types/database'

type VenueClusterDrawerProps = {
  venue: Venue | null
  sessions: SessionWithDetails[]
  isOpen: boolean
  onClose: () => void
  onSelectSession: (session: SessionWithDetails) => void
}

export function VenueClusterDrawer({
  venue,
  sessions,
  isOpen,
  onClose,
  onSelectSession,
}: VenueClusterDrawerProps) {
  if (!venue) return null

  const liveCount = sessions.filter((s) => s.status === 'live').length

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-charcoal/30 z-40 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`
          fixed bottom-0 left-0 right-0 z-50
          bg-cream rounded-t-2xl shadow-xl
          transform transition-transform duration-300 ease-out
          ${isOpen ? 'translate-y-0' : 'translate-y-full'}
        `}
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {/* Handle */}
        <div className="flex justify-center py-3">
          <div className="w-10 h-1 bg-clay/30 rounded-full" />
        </div>

        <div className="px-4 pb-6">
          {/* Header */}
          <div className="mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-charcoal">{venue.name}</h2>
              {liveCount > 0 && (
                <span className="flex items-center gap-1 text-xs font-semibold text-sage">
                  <span className="w-1.5 h-1.5 bg-sage rounded-full animate-pulse" />
                  {liveCount} live
                </span>
              )}
            </div>
            <p className="text-sm text-clay mt-0.5">
              {sessions.length} truck{sessions.length !== 1 ? 's' : ''} here today
            </p>
          </div>

          {/* Truck list */}
          <div className="space-y-2">
            {sessions.map((session) => {
              const { truck, status, ends_at } = session
              const isLive = status === 'live'
              const endTime = new Date(ends_at).toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              })

              return (
                <button
                  key={session.id}
                  onClick={() => {
                    onClose()
                    setTimeout(() => onSelectSession(session), 300)
                  }}
                  className="w-full flex items-center gap-3 p-3 rounded-xl border border-clay/20 bg-cream hover:border-clay/40 transition-colors text-left"
                >
                  {/* Photo */}
                  <div className="w-12 h-12 rounded-lg bg-fern/20 flex-shrink-0 overflow-hidden">
                    {truck.photo_url ? (
                      <img
                        src={truck.photo_url}
                        alt={truck.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-lg">
                        🚚
                      </div>
                    )}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-charcoal text-sm truncate">
                        {truck.name}
                      </span>
                      {isLive && (
                        <span className="flex items-center gap-1 text-xs font-semibold text-sage flex-shrink-0">
                          <span className="w-1.5 h-1.5 bg-sage rounded-full animate-pulse" />
                          Live
                        </span>
                      )}
                    </div>
                    {truck.cuisine_type && (
                      <p className="text-xs text-clay truncate">{truck.cuisine_type}</p>
                    )}
                    <p className="text-xs text-clay mt-0.5">
                      {isLive ? `Open until ${endTime}` : `Scheduled until ${endTime}`}
                    </p>
                  </div>

                  {/* Chevron */}
                  <svg className="w-4 h-4 text-clay/50 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              )
            })}
          </div>
        </div>
      </div>
    </>
  )
}
