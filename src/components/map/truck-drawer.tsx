'use client'

import { useEffect, useState, useRef } from 'react'
import Link from 'next/link'
import type { SessionWithDetails } from '@/hooks/use-truck-sessions'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'
import { ClaimTruckModal, ClaimSuccessModal } from '@/components/claim-truck-modal'
import { TruckIcon } from '@/components/icons/truck-icon'
import { useUserLocation } from '@/hooks/use-user-location'
import { RECOMMEND_RADIUS_M, distanceInMeters } from '@/lib/geo'

type TruckDrawerProps = {
  session: SessionWithDetails | null
  isOpen: boolean
  onClose: () => void
  userId?: string
}

function Spinner({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={`animate-spin ${className}`} fill="none" viewBox="0 0 24 24">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  )
}

export function TruckDrawer({
  session,
  isOpen,
  onClose,
  userId,
}: TruckDrawerProps) {
  const [isFollowing, setIsFollowing] = useState(false)
  const [followLoading, setFollowLoading] = useState(false)
  const [flagLoading, setFlagLoading] = useState(false)
  const [showFlagConfirm, setShowFlagConfirm] = useState(false)
  const [showClaimModal, setShowClaimModal] = useState(false)
  const [showClaimSuccess, setShowClaimSuccess] = useState(false)
  const [hasRecommended, setHasRecommended] = useState(false)
  const [recommendLoading, setRecommendLoading] = useState(false)
  const [dragY, setDragY] = useState(0)
  const startY = useRef(0)
  const isDragging = useRef(false)
  const supabase = createClient()
  const { showToast } = useToast()
  const { location: userLocation, permissionDenied: locationDenied } =
    useUserLocation()

  // Soft location gate: you can only cheer for a truck you're actually at.
  // Falls open only when we genuinely can't tell (no venue coordinates);
  // an unknown user location keeps the button disabled.
  const venueCoords =
    session?.venue?.lat != null && session?.venue?.lng != null
      ? { latitude: Number(session.venue.lat), longitude: Number(session.venue.lng) }
      : null

  const distanceToVenue =
    userLocation && venueCoords
      ? distanceInMeters(userLocation, venueCoords)
      : null

  const isWithinRecommendRadius = venueCoords
    ? distanceToVenue != null && distanceToVenue <= RECOMMEND_RADIUS_M
    : true

  const recommendBlockedReason = !venueCoords
    ? null
    : locationDenied
      ? 'Turn on location to recommend this truck'
      : !userLocation
        ? 'Finding your location…'
        : !isWithinRecommendRadius
          ? 'Get closer to the truck to recommend it'
          : null

  // Check if user is following this truck
  useEffect(() => {
    if (!userId || !session) return

    const checkFollow = async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any)
        .from('follows')
        .select('id')
        .eq('customer_id', userId)
        .eq('truck_id', session.truck.id)
        .single()

      setIsFollowing(!!data)
    }

    checkFollow()
  }, [userId, session, supabase])

  // Check if user has already recommended this truck during this live session.
  //
  // Scoped to session_id to match the unique constraint on the table
  // (customer_id, session_id) and the product rule of one recommendation per
  // visit. Querying by truck_id instead meant the UI blocked a repeat visitor
  // forever, and .single() threw once a second row existed.
  useEffect(() => {
    if (!userId || !session) {
      setHasRecommended(false)
      return
    }

    let cancelled = false

    const checkRecommendation = async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any)
        .from('recommendations')
        .select('id')
        .eq('customer_id', userId)
        .eq('session_id', session.id)
        .maybeSingle()

      if (!cancelled) setHasRecommended(!!data)
    }

    checkRecommendation()

    return () => {
      cancelled = true
    }
  }, [userId, session, supabase])

  // Reset modals and drag state when drawer closes
  useEffect(() => {
    if (!isOpen) {
      setShowFlagConfirm(false)
      setShowClaimModal(false)
      setShowClaimSuccess(false)
      setDragY(0)
    }
  }, [isOpen])

  const handleFollow = async () => {
    if (!userId || !session) return

    setFollowLoading(true)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const client = supabase as any
      if (isFollowing) {
        await client
          .from('follows')
          .delete()
          .eq('customer_id', userId)
          .eq('truck_id', session.truck.id)
        setIsFollowing(false)
      } else {
        await client.from('follows').insert({
          customer_id: userId,
          truck_id: session.truck.id,
        })
        setIsFollowing(true)
      }
    } catch (err) {
      console.error('Error toggling follow:', err)
      showToast('Something went wrong. Please try again.', 'error')
    } finally {
      setFollowLoading(false)
    }
  }

  const handleFlag = async () => {
    if (!userId || !session) return

    setFlagLoading(true)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase as any).from('flags').insert({
        customer_id: userId,
        session_id: session.id,
      })
      showToast("Thanks for the feedback! We'll look into it.")
      setShowFlagConfirm(false)
    } catch (err) {
      console.error('Error flagging:', err)
      showToast('Something went wrong. Please try again.', 'error')
    } finally {
      setFlagLoading(false)
    }
  }

  const handleRecommend = async () => {
    if (!userId || !session || session.status !== 'live') return
    if (!isWithinRecommendRadius) return

    setRecommendLoading(true)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const client = supabase as any

      const { error } = await client.from('recommendations').insert({
        customer_id: userId,
        truck_id: session.truck.id,
        session_id: session.id,
        sentiment: 'recommend',
      })

      if (error) throw error

      // trucks.recommend_count is maintained by the on_recommendation_created
      // trigger. Writing it from here too double-counted (and was silently
      // dropped by RLS, since customers can't update trucks).

      setHasRecommended(true)
      showToast('Thanks for the recommendation!')
    } catch (err) {
      console.error('Error recommending:', err)
      showToast('Something went wrong. Please try again.', 'error')
    } finally {
      setRecommendLoading(false)
    }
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
    // Only allow dragging down
    if (diff > 0) {
      setDragY(diff)
    }
  }

  const handleTouchEnd = () => {
    isDragging.current = false
    if (dragY > 100) {
      onClose()
    }
    setDragY(0)
  }

  if (!session) return null

  const { truck, venue, status, ends_at } = session
  const endTime = new Date(ends_at).toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  })

  return (
    <>
      {/* Backdrop */}
      <div
        className={`
          fixed inset-0 bg-charcoal/30 z-40 transition-opacity
          ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}
        `}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`
          fixed bottom-0 left-0 right-0 z-50
          bg-cream rounded-t-2xl shadow-xl
          transform transition-transform ease-out
          ${isOpen ? 'translate-y-0' : 'translate-y-full'}
          ${dragY > 0 ? '' : 'duration-300'}
          max-h-[70vh] overflow-y-auto
        `}
        style={{ transform: isOpen && dragY > 0 ? `translateY(${dragY}px)` : undefined }}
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

        <div className="px-4 pb-6" style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}>
          {/* Header */}
          <div className="flex items-start gap-4">
            {/* Photo */}
            <div className="w-20 h-20 rounded-xl bg-fern/20 flex-shrink-0 overflow-hidden">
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

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold text-charcoal truncate">
                  {truck.name}
                </h2>
                {truck.verified && (
                  <span className="text-sage flex-shrink-0" title="Verified">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                  </span>
                )}
                {status === 'live' && (
                  <span className="flex items-center gap-1 text-xs font-semibold text-sage">
                    <span className="w-2 h-2 bg-sage rounded-full animate-pulse" />
                    Live
                  </span>
                )}
              </div>

              {truck.cuisine_type && (
                <p className="text-sm text-clay">{truck.cuisine_type}</p>
              )}

              {venue && (
                <div className="mt-1">
                  <p className="text-sm text-charcoal">
                    at <span className="font-semibold">{venue.name}</span>
                  </p>
                  {venue.lat && venue.lng && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${venue.lat},${venue.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-sm text-amber hover:text-amber/80 mt-1"
                    >
                      Get Directions
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                        <polyline points="15 3 21 3 21 9" />
                        <line x1="10" y1="14" x2="21" y2="3" />
                      </svg>
                    </a>
                  )}
                </div>
              )}

              <p className="text-sm text-clay mt-1">
                {status === 'live'
                  ? `Open until ${endTime}`
                  : status === 'scheduled'
                    ? `Scheduled until ${endTime}`
                    : 'Recently closed'}
              </p>
            </div>
          </div>

          {/* Stats */}
          <div className="mt-4 flex items-center gap-4">
            <div className="flex items-center gap-1 text-sm text-clay">
              <span className="text-amber">★</span>
              <span>
                {truck.recommend_count} people recommend this truck
              </span>
            </div>
          </div>

          {/* External links */}
          {(truck.website_url || truck.menu_url || truck.menu_image_url) && (
            <div className="mt-4 flex gap-2">
              {truck.website_url && (
                <a
                  href={truck.website_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm text-amber bg-amber/10 hover:bg-amber/20 px-3 py-1.5 rounded-lg font-medium"
                >
                  Website
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                </a>
              )}
              {(truck.menu_url || truck.menu_image_url) && (
                <a
                  href={truck.menu_url || truck.menu_image_url || ''}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1.5 text-sm text-amber bg-amber/10 hover:bg-amber/20 px-3 py-1.5 rounded-lg font-medium"
                >
                  Menu
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
                    <polyline points="15 3 21 3 21 9" />
                    <line x1="10" y1="14" x2="21" y2="3" />
                  </svg>
                </a>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="mt-4 flex gap-3">
            {/* Follow button - different states for logged in/out */}
            {userId ? (
              <button
                onClick={handleFollow}
                disabled={followLoading}
                className={`
                  flex-1 py-2.5 rounded-lg font-semibold transition-colors
                  flex items-center justify-center gap-2
                  ${
                    isFollowing
                      ? 'bg-amber/10 text-amber border border-amber'
                      : 'bg-amber text-cream'
                  }
                  disabled:opacity-50
                `}
              >
                {followLoading ? (
                  <Spinner className="w-5 h-5" />
                ) : (
                  <>
                    <svg
                      width="18"
                      height="18"
                      viewBox="0 0 24 24"
                      fill={isFollowing ? 'currentColor' : 'none'}
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                    </svg>
                    {isFollowing ? 'Following' : 'Follow'}
                  </>
                )}
              </button>
            ) : (
              <Link
                href="/auth/login"
                className="flex-1 py-2.5 rounded-lg font-semibold bg-amber text-cream hover:bg-amber/90 flex items-center justify-center gap-2"
              >
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
                </svg>
                Sign in to follow
              </Link>
            )}

            {/* Recommend button - live trucks, logged in, and nearby */}
            {userId && status === 'live' ? (
              <button
                onClick={handleRecommend}
                disabled={
                  recommendLoading || hasRecommended || !isWithinRecommendRadius
                }
                title={recommendBlockedReason ?? undefined}
                className={`
                  flex-1 py-2.5 rounded-lg font-semibold transition-colors
                  flex items-center justify-center gap-2
                  ${
                    hasRecommended
                      ? 'bg-sage/10 text-sage border border-sage'
                      : 'bg-sage text-cream hover:bg-sage/90'
                  }
                  disabled:opacity-50
                `}
              >
                {recommendLoading ? (
                  <Spinner className="w-5 h-5" />
                ) : hasRecommended ? (
                  'Recommended'
                ) : (
                  'Recommend'
                )}
              </button>
            ) : !userId ? (
              <Link
                href="/auth/login"
                className="flex-1 py-2.5 rounded-lg font-semibold bg-sage text-cream text-center hover:bg-sage/90"
              >
                Sign in to recommend
              </Link>
            ) : (
              <button
                disabled
                className="flex-1 py-2.5 rounded-lg font-semibold bg-clay/20 text-clay cursor-not-allowed"
                title="Only live trucks can be recommended"
              >
                Recommend
              </button>
            )}
          </div>

          {/* Explain a disabled recommend button rather than leaving it dead */}
          {userId && status === 'live' && !hasRecommended && recommendBlockedReason && (
            <p className="mt-2 text-xs text-clay text-center">
              {recommendBlockedReason}
            </p>
          )}

          {/* Flag section */}
          {userId && status === 'live' && (
            <div className="mt-4">
              {showFlagConfirm ? (
                <div className="bg-rust/5 border border-rust/20 rounded-lg p-3">
                  <p className="text-sm text-charcoal mb-2">
                    Flag this truck as not here?
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowFlagConfirm(false)}
                      disabled={flagLoading}
                      className="flex-1 py-1.5 text-sm border border-clay/30 rounded text-clay hover:bg-clay/5"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleFlag}
                      disabled={flagLoading}
                      className="flex-1 py-1.5 text-sm bg-rust text-cream rounded hover:bg-rust/90 flex items-center justify-center gap-1"
                    >
                      {flagLoading ? <Spinner className="w-4 h-4" /> : 'Yes, flag it'}
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => setShowFlagConfirm(true)}
                  className="text-xs text-clay/60 hover:text-clay underline"
                >
                  Something seem off?
                </button>
              )}
            </div>
          )}

          {/* Description */}
          {truck.description && (
            <div className="mt-4 pt-4 border-t border-clay/20">
              <p className="text-sm text-clay">{truck.description}</p>
            </div>
          )}

          {/* Claim link - only show for unclaimed trucks */}
          {truck.claimed === false && (
            <div className="mt-6 pt-4 border-t border-clay/20">
              <button
                onClick={() => setShowClaimModal(true)}
                className="text-sm text-amber bg-amber/10 hover:bg-amber/20 px-3 py-1.5 rounded-lg font-medium"
              >
                Is this your truck? Claim it
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Claim modals */}
      {showClaimModal && (
        <ClaimTruckModal
          truck={truck}
          onClose={() => setShowClaimModal(false)}
          onSuccess={() => {
            setShowClaimModal(false)
            setShowClaimSuccess(true)
          }}
        />
      )}

      {showClaimSuccess && (
        <ClaimSuccessModal onClose={() => setShowClaimSuccess(false)} />
      )}
    </>
  )
}
