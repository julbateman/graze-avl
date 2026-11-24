'use client'

import { useState, useEffect } from 'react'
import type { TruckSession, Venue } from '@/types/database'

type SessionWithVenue = TruckSession & { venue: Venue | null }

type ActiveSessionProps = {
  session: SessionWithVenue
  onEnd: () => void
  loading?: boolean
}

function Spinner({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  )
}

export function ActiveSession({ session, onEnd, loading }: ActiveSessionProps) {
  const [showConfirm, setShowConfirm] = useState(false)
  const [timeLeft, setTimeLeft] = useState('')

  useEffect(() => {
    const updateTime = () => {
      const end = new Date(session.ends_at)
      const now = new Date()
      const diff = end.getTime() - now.getTime()

      if (diff <= 0) {
        setTimeLeft('Ending soon')
        return
      }

      const hours = Math.floor(diff / (1000 * 60 * 60))
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))

      if (hours > 0) {
        setTimeLeft(`${hours}h ${minutes}m left`)
      } else {
        setTimeLeft(`${minutes}m left`)
      }
    }

    updateTime()
    const interval = setInterval(updateTime, 60000)
    return () => clearInterval(interval)
  }, [session.ends_at])

  const endTime = new Date(session.ends_at).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })

  return (
    <div className="bg-sage/10 rounded-xl border border-sage/30 p-4">
      {/* Live indicator */}
      <div className="flex items-center gap-2 mb-3">
        <span className="flex items-center gap-1.5 text-sm font-semibold text-sage">
          <span className="w-2.5 h-2.5 bg-sage rounded-full animate-pulse" />
          You&apos;re Live!
        </span>
        <span className="text-sm text-clay">{timeLeft}</span>
      </div>

      {/* Session info */}
      <div className="mb-4">
        {session.venue && (
          <p className="font-semibold text-charcoal">{session.venue.name}</p>
        )}
        <p className="text-sm text-clay">Until {endTime}</p>
        {session.note && (
          <p className="mt-2 text-sm text-clay italic">&quot;{session.note}&quot;</p>
        )}
      </div>

      {/* End shift button */}
      {!showConfirm ? (
        <button
          onClick={() => setShowConfirm(true)}
          className="w-full py-2.5 border border-rust/50 text-rust rounded-lg font-semibold hover:bg-rust/5"
        >
          End Shift
        </button>
      ) : (
        <div className="space-y-2">
          <p className="text-sm text-charcoal text-center">
            End your shift early?
          </p>
          <div className="flex gap-2">
            <button
              onClick={() => setShowConfirm(false)}
              disabled={loading}
              className="flex-1 py-2 border border-clay/30 rounded-lg text-clay hover:bg-clay/5 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              onClick={onEnd}
              disabled={loading}
              className="flex-1 py-2 bg-rust text-cream rounded-lg font-semibold hover:bg-rust/90 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {loading ? <Spinner className="w-4 h-4" /> : 'End Shift'}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
