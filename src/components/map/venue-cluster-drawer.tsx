'use client'

import { useState, useRef } from 'react'
import type { SessionWithDetails } from '@/hooks/use-truck-sessions'
import type { Venue } from '@/types/database'
import { TruckIcon } from '@/components/icons/truck-icon'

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
  const [dragY, setDragY] = useState(0)
  const startY = useRef(0)
  const isDragging = useRef(false)

  // Reset drag state as part of closing, instead of in an effect afterwards.
  const close = () => {
    setDragY(0)
    onClose()
  }

  // Swipe-to-close handlers
  const handleTouchStart = (e: React.TouchEvent) => {
    startY.current = e.touches[0].clientY
    isDragging.current = true
  }

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging.current) return
    const currentY = e.touches[0].clientY
    const diff = currentY - startY.current
    if (diff > 0) {
      setDragY(diff)
    }
  }

  const handleTouchEnd = () => {
    isDragging.current = false
    if (dragY > 100) {
      close()
    } else {
      setDragY(0)
    }
  }

  if (!venue) return null

  const liveCount = sessions.filter((s) => s.status === 'live').length
  const scheduledCount = sessions.filter((s) => s.status === 'scheduled').length

  // Sort sessions: live first, then scheduled
  const sortedSessions = [...sessions].sort((a, b) => {
    if (a.status === 'live' && b.status !== 'live') return -1
    if (a.status !== 'live' && b.status === 'live') return 1
    return 0
  })

  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-charcoal/30 z-40 transition-opacity ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        onClick={close}
      />

      {/* Drawer */}
      <div
        className={`
          fixed bottom-0 left-0 right-0 z-50
          bg-cream rounded-t-2xl shadow-xl
          transform transition-transform ease-out
          ${isOpen ? 'translate-y-0' : 'translate-y-full'}
          ${dragY > 0 ? '' : 'duration-300'}
        `}
        style={{
          paddingBottom: 'env(safe-area-inset-bottom, 0px)',
          transform: isOpen && dragY > 0 ? `translateY(${dragY}px)` : undefined,
        }}
      >
        {/* Handle - swipe to close */}
        <div
          className="flex justify-center py-3 cursor-grab active:cursor-grabbing touch-none"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
        >
          <div className="w-10 h-1 bg-clay/30 rounded-full" />
        </div>

        <div className="px-4 pb-6">
          {/* Header */}
          <div className="mb-4">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-semibold text-charcoal">{venue.name}</h2>
            </div>
            <p className="text-sm text-clay mt-0.5">
              {liveCount > 0 && scheduledCount > 0 ? (
                <><span className="text-sage font-medium">{liveCount} live</span> · {scheduledCount} opening later</>
              ) : liveCount > 0 ? (
                <span className="text-sage font-medium">{liveCount} truck{liveCount !== 1 ? 's' : ''} live now</span>
              ) : (
                <>{scheduledCount} truck{scheduledCount !== 1 ? 's' : ''} scheduled</>
              )}
            </p>
          </div>

          {/* Truck list */}
          <div className="space-y-2">
            {sortedSessions.map((session) => {
              const { truck, status, ends_at, starts_at } = session
              const isLive = status === 'live'
              const endTime = new Date(ends_at).toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              })
              const startTime = new Date(starts_at).toLocaleTimeString([], {
                hour: 'numeric',
                minute: '2-digit',
              })

              return (
                <button
                  key={session.id}
                  onClick={() => {
                    close()
                    setTimeout(() => onSelectSession(session), 300)
                  }}
                  className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-colors text-left ${
                    isLive
                      ? 'border-sage/30 bg-sage/5 hover:border-sage/50'
                      : 'border-clay/20 bg-cream hover:border-clay/40'
                  }`}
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
                      <div className="w-full h-full flex items-center justify-center text-clay">
                        <TruckIcon size="sm" />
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
                      {isLive ? `Open until ${endTime}` : `Opens ${startTime}`}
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
