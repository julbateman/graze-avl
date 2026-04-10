'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Wordmark } from '@/components/wordmark'
import { SignOutButton } from '@/components/signout-button'
import { TruckForm } from '@/components/owner/truck-form'
import { GoLiveModal } from '@/components/owner/go-live-modal'
import { ActiveSession } from '@/components/owner/active-session'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'
import type { Truck, TruckSession, Venue, Profile } from '@/types/database'

type SessionWithVenue = TruckSession & { venue: Venue | null }

type OwnerDashboardClientProps = {
  profile: Profile
  initialTruck: Truck | null
  initialSession: SessionWithVenue | null
}

export function OwnerDashboardClient({
  profile,
  initialTruck,
  initialSession,
}: OwnerDashboardClientProps) {
  const router = useRouter()
  const supabase = createClient()

  // Check if initial session is expired
  const isSessionExpired = initialSession
    ? new Date(initialSession.ends_at) < new Date()
    : false

  const [truck, setTruck] = useState<Truck | null>(initialTruck)
  const [activeSession, setActiveSession] = useState<SessionWithVenue | null>(
    isSessionExpired ? null : initialSession
  )
  const [showTruckForm, setShowTruckForm] = useState(false)
  const [showGoLive, setShowGoLive] = useState(false)
  const [endingSession, setEndingSession] = useState(false)
  const { showToast } = useToast()

  // Auto-close expired session on mount
  useEffect(() => {
    if (isSessionExpired && initialSession) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      ;(supabase as any)
        .from('truck_sessions')
        .update({
          status: 'closed',
          closed_at: new Date().toISOString(),
        })
        .eq('id', initialSession.id)
        .then(() => {
          router.refresh()
        })
    }
  }, [])

  const handleTruckCreated = (newTruck: Truck) => {
    setTruck(newTruck)
    setShowTruckForm(false)
  }

  const handleTruckUpdated = (updatedTruck: Truck) => {
    setTruck(updatedTruck)
    setShowTruckForm(false)
  }

  const handleGoLive = (session: SessionWithVenue) => {
    setActiveSession(session)
    setShowGoLive(false)
  }

  const handleEndSession = async () => {
    if (!activeSession) return

    setEndingSession(true)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as any)
        .from('truck_sessions')
        .update({
          status: 'closed',
          closed_at: new Date().toISOString(),
        })
        .eq('id', activeSession.id)

      if (error) throw error

      setActiveSession(null)
      router.refresh()
    } catch (err) {
      console.error('Error ending session:', err)
      showToast('Failed to end shift. Please try again.', 'error')
    } finally {
      setEndingSession(false)
    }
  }

  return (
    <div className="min-h-screen bg-cream">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-clay/20">
        <Wordmark size="sm" showTagline={false} />
        <nav className="flex items-center gap-3">
          <Link
            href="/"
            className="text-sm font-semibold text-clay hover:text-charcoal"
          >
            View Map
          </Link>
          <SignOutButton className="text-sm font-semibold text-clay hover:text-charcoal" />
        </nav>
      </header>

      <main className="max-w-lg mx-auto px-4 py-6">
        <h1 className="text-2xl font-semibold text-charcoal mb-6">
          Owner Dashboard
        </h1>

        {/* No truck yet */}
        {!truck && !showTruckForm && (
          <div className="bg-white rounded-xl border border-clay/20 p-6 text-center">
            <div className="text-4xl mb-4">🚚</div>
            <h2 className="text-lg font-semibold text-charcoal mb-2">
              Set up your truck
            </h2>
            <p className="text-sm text-clay mb-4">
              Add your truck details to start appearing on the map.
            </p>
            <button
              onClick={() => setShowTruckForm(true)}
              className="bg-amber text-cream px-6 py-2.5 rounded-lg font-semibold hover:bg-amber/90"
            >
              Add My Truck
            </button>
          </div>
        )}

        {/* Truck form - creating new */}
        {!truck && showTruckForm && (
          <TruckForm
            onSuccess={handleTruckCreated}
            onCancel={() => setShowTruckForm(false)}
          />
        )}

        {/* Truck form - editing */}
        {truck && showTruckForm && (
          <TruckForm
            truck={truck}
            onSuccess={handleTruckUpdated}
            onCancel={() => setShowTruckForm(false)}
          />
        )}

        {/* Has truck, show dashboard */}
        {truck && !showTruckForm && (
          <div className="space-y-4">
            {/* Truck card */}
            <div className="bg-white rounded-xl border border-clay/20 p-4">
              <div className="flex items-start gap-4">
                <div className="w-16 h-16 rounded-lg bg-fern/20 flex-shrink-0 overflow-hidden">
                  {truck.photo_url ? (
                    <img
                      src={truck.photo_url}
                      alt={truck.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl">
                      🚚
                    </div>
                  )}
                </div>
                <div className="flex-1">
                  <h2 className="font-semibold text-charcoal">{truck.name}</h2>
                  {truck.cuisine_type && (
                    <p className="text-sm text-clay">{truck.cuisine_type}</p>
                  )}
                  <p className="text-sm text-clay mt-1">
                    {truck.recommend_count} recommendations
                  </p>
                </div>
                <button
                  onClick={() => setShowTruckForm(true)}
                  className="text-sm text-amber hover:text-amber/80"
                >
                  Edit
                </button>
              </div>
            </div>

            {/* Active session */}
            {activeSession ? (
              <ActiveSession
                session={activeSession}
                onEnd={handleEndSession}
                loading={endingSession}
              />
            ) : (
              /* Go Live CTA */
              <div className="bg-fern/10 rounded-xl border border-fern/30 p-6 text-center">
                <h2 className="text-lg font-semibold text-charcoal mb-2">
                  You're off today
                </h2>
                <p className="text-sm text-clay mb-4">
                  Ready to serve? Let customers know where to find you.
                </p>
                <button
                  onClick={() => setShowGoLive(true)}
                  className="bg-sage text-cream px-6 py-3 rounded-lg font-semibold hover:bg-sage/90 text-lg"
                >
                  Go Live Now
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Go Live Modal */}
      {showGoLive && truck && (
        <GoLiveModal
          truck={truck}
          onSuccess={handleGoLive}
          onClose={() => setShowGoLive(false)}
        />
      )}
    </div>
  )
}
