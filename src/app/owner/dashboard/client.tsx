'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Wordmark } from '@/components/wordmark'
import { SignOutButton } from '@/components/signout-button'
import { TruckForm } from '@/components/owner/truck-form'
import { GoLiveModal } from '@/components/owner/go-live-modal'
import { ScheduleSessionModal } from '@/components/owner/schedule-session-modal'
import { ActiveSession } from '@/components/owner/active-session'
import { ScheduleManager } from '@/components/owner/schedule-manager'
import { TruckIcon } from '@/components/icons/truck-icon'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'
import type { Truck, TruckSession, TruckSchedule, Venue, Profile } from '@/types/database'

type SessionWithVenue = TruckSession & { venue: Venue | null }
type ScheduleWithVenue = TruckSchedule & { venue: Venue | null }

type OwnerDashboardClientProps = {
  profile: Profile
  initialTruck: Truck | null
  initialSession: SessionWithVenue | null
  initialScheduledSessions: SessionWithVenue[]
  initialSchedules: ScheduleWithVenue[]
}

export function OwnerDashboardClient({
  profile,
  initialTruck,
  initialSession,
  initialScheduledSessions,
  initialSchedules,
}: OwnerDashboardClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const [emailVerified, setEmailVerified] = useState(profile.email_verified)

  // Check if initial session is expired
  const isSessionExpired = initialSession
    ? new Date(initialSession.ends_at) < new Date()
    : false

  const [truck, setTruck] = useState<Truck | null>(initialTruck)
  const [activeSession, setActiveSession] = useState<SessionWithVenue | null>(
    isSessionExpired ? null : initialSession
  )
  const [scheduledSessions, setScheduledSessions] = useState<SessionWithVenue[]>(
    initialScheduledSessions
  )
  const [showTruckForm, setShowTruckForm] = useState(false)
  const [showGoLive, setShowGoLive] = useState(false)
  const [showScheduleModal, setShowScheduleModal] = useState(false)
  const [endingSession, setEndingSession] = useState(false)
  const [cancelingSession, setCancelingSession] = useState<string | null>(null)
  const [resendingVerification, setResendingVerification] = useState(false)
  const { showToast } = useToast()

  const handleResendVerification = async () => {
    setResendingVerification(true)
    const res = await fetch('/api/auth/send-verification', { method: 'POST' })
    setResendingVerification(false)
    if (res.ok) {
      showToast('Verification email sent!')
    } else {
      showToast('Failed to send email. Please try again.', 'error')
    }
  }

  // Handle verification success/error
  useEffect(() => {
    const verified = searchParams.get('verified')
    const error = searchParams.get('error')

    if (verified === 'true') {
      setEmailVerified(true)
      showToast('Email verified successfully!')
      router.replace('/owner/dashboard')
    } else if (error) {
      showToast(`Verification error: ${error}`, 'error')
      router.replace('/owner/dashboard')
    }
  }, [searchParams])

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

  const handleScheduleSession = (session: SessionWithVenue) => {
    setScheduledSessions((prev) => [...prev, session].sort(
      (a, b) => new Date(a.starts_at).getTime() - new Date(b.starts_at).getTime()
    ))
    setShowScheduleModal(false)
    showToast('Session scheduled!')
  }

  const handleCancelScheduledSession = async (sessionId: string) => {
    setCancelingSession(sessionId)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as any)
        .from('truck_sessions')
        .update({ status: 'closed', closed_at: new Date().toISOString() })
        .eq('id', sessionId)

      if (error) throw error

      setScheduledSessions((prev) => prev.filter((s) => s.id !== sessionId))
      showToast('Session canceled')
    } catch (err) {
      console.error('Error canceling session:', err)
      showToast('Failed to cancel session', 'error')
    } finally {
      setCancelingSession(null)
    }
  }

  const handleGoLiveNow = async (session: SessionWithVenue) => {
    try {
      const now = new Date().toISOString()
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data, error } = await (supabase as any)
        .from('truck_sessions')
        .update({
          status: 'live',
          went_live_at: now,
          starts_at: now,
        })
        .eq('id', session.id)
        .select('*, venue:venues(*)')
        .single()

      if (error) throw error

      setScheduledSessions((prev) => prev.filter((s) => s.id !== session.id))
      setActiveSession(data as SessionWithVenue)
      showToast("You're live!")
    } catch (err) {
      console.error('Error going live:', err)
      showToast('Failed to go live', 'error')
    }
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
        <Wordmark size="sm" />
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

      {/* Verification Banner */}
      {!emailVerified && (
        <div className="bg-amber/10 border-b border-amber/30 px-4 py-3">
          <div className="max-w-lg mx-auto flex items-center justify-between gap-4">
            <div className="flex-1">
              <p className="text-sm font-medium text-charcoal">
                Please verify your email
              </p>
              <p className="text-xs text-clay">
                Check your inbox for a verification link to access all features.
              </p>
            </div>
            <button
              onClick={handleResendVerification}
              disabled={resendingVerification}
              className="text-sm font-semibold text-amber hover:text-amber/80 disabled:opacity-50 whitespace-nowrap"
            >
              {resendingVerification ? 'Sending...' : 'Resend'}
            </button>
          </div>
        </div>
      )}

      <main className="max-w-lg mx-auto px-4 py-6">
        <h1 className="text-2xl font-semibold text-charcoal mb-6">
          Owner Dashboard
        </h1>

        {/* No truck yet */}
        {!truck && !showTruckForm && (
          <div className="bg-white rounded-xl border border-clay/20 p-6 text-center">
            <div className="text-clay mb-4">
              <TruckIcon size="xl" />
            </div>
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
                    <div className="w-full h-full flex items-center justify-center text-clay">
                      <TruckIcon size="lg" />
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
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    onClick={() => setShowGoLive(true)}
                    className="bg-sage text-cream px-6 py-3 rounded-lg font-semibold hover:bg-sage/90 text-lg"
                  >
                    Go Live Now
                  </button>
                  <button
                    onClick={() => setShowScheduleModal(true)}
                    className="border-2 border-sage text-sage px-6 py-3 rounded-lg font-semibold hover:bg-sage/10"
                  >
                    Schedule for Later
                  </button>
                </div>
              </div>
            )}

            {/* Upcoming scheduled sessions */}
            {scheduledSessions.length > 0 && (
              <div className="bg-white rounded-xl border border-clay/20 p-4">
                <h2 className="font-semibold text-charcoal mb-3">Upcoming Sessions</h2>
                <div className="space-y-2">
                  {scheduledSessions.map((session) => (
                    <div
                      key={session.id}
                      className="flex items-center justify-between bg-amber/5 rounded-lg px-3 py-2"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-charcoal">
                          {new Date(session.starts_at).toLocaleDateString([], {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                          })}
                        </p>
                        <p className="text-xs text-clay">
                          {new Date(session.starts_at).toLocaleTimeString([], {
                            hour: 'numeric',
                            minute: '2-digit',
                          })} – {new Date(session.ends_at).toLocaleTimeString([], {
                            hour: 'numeric',
                            minute: '2-digit',
                          })}
                          {session.venue && ` @ ${session.venue.name}`}
                        </p>
                      </div>
                      <div className="flex gap-2 ml-2">
                        <button
                          onClick={() => handleGoLiveNow(session)}
                          className="text-xs text-sage hover:text-sage/80 font-medium"
                        >
                          Go Live
                        </button>
                        <button
                          onClick={() => handleCancelScheduledSession(session.id)}
                          disabled={cancelingSession === session.id}
                          className="text-xs text-rust hover:text-rust/80 disabled:opacity-50"
                        >
                          {cancelingSession === session.id ? '...' : 'Cancel'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
                {!activeSession && (
                  <button
                    onClick={() => setShowScheduleModal(true)}
                    className="w-full mt-3 py-2 border border-dashed border-clay/30 rounded-lg text-sm text-clay hover:border-amber hover:text-amber"
                  >
                    + Schedule another session
                  </button>
                )}
              </div>
            )}

            {/* Weekly Schedule Manager */}
            <ScheduleManager truck={truck} initialSchedules={initialSchedules} />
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

      {/* Schedule Session Modal */}
      {showScheduleModal && truck && (
        <ScheduleSessionModal
          truck={truck}
          onSuccess={handleScheduleSession}
          onClose={() => setShowScheduleModal(false)}
        />
      )}
    </div>
  )
}
