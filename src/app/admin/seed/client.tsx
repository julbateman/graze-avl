'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import type { Truck, Venue } from '@/types/database'
import { ScheduleModal } from '@/components/admin/schedule-modal'
import { VenueForm } from '@/components/admin/venue-form'
import { TruckIcon } from '@/components/icons/truck-icon'
import { createClient } from '@/lib/supabase/client'

type SeedClientProps = {
  venues: Venue[]
  unclaimedTrucks: Truck[]
}

export function SeedClient({ venues: initialVenues, unclaimedTrucks }: SeedClientProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()
  const [schedulingTruck, setSchedulingTruck] = useState<Truck | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Form state - initialize from URL params if present
  const [name, setName] = useState('')
  const [cuisineType, setCuisineType] = useState('')
  const [description, setDescription] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [selectedVenueId, setSelectedVenueId] = useState<string>('')
  const [venues, setVenues] = useState(initialVenues)
  const [suggestionId, setSuggestionId] = useState<string | null>(null)

  // Pre-fill from URL params (from suggestion flow)
  useEffect(() => {
    const nameParam = searchParams.get('name')
    const websiteParam = searchParams.get('website')
    const suggestionIdParam = searchParams.get('suggestion_id')

    if (nameParam) setName(nameParam)
    if (websiteParam) setWebsiteUrl(websiteParam)
    if (suggestionIdParam) setSuggestionId(suggestionIdParam)
  }, [searchParams])

  const copyClaimLink = async (truckId: string) => {
    const url = `${window.location.origin}/claim/${truckId}`
    await navigator.clipboard.writeText(url)
    setCopiedId(truckId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  // New venue form
  const [showNewVenue, setShowNewVenue] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      const response = await fetch('/api/admin/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'truck',
          data: {
            name,
            cuisine_type: cuisineType || null,
            description: description || null,
            photo_url: photoUrl || null,
            website_url: websiteUrl || null,
          },
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        setError(result.error || 'Failed to seed truck')
        setLoading(false)
        return
      }

      setSuccess(true)

      // Mark suggestion as added if this came from a suggestion
      if (suggestionId) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await (supabase as any)
          .from('truck_suggestions')
          .update({
            status: 'added',
            reviewed_at: new Date().toISOString(),
          })
          .eq('id', suggestionId)
      }

      // Reset form
      setName('')
      setCuisineType('')
      setDescription('')
      setPhotoUrl('')
      setWebsiteUrl('')
      setSelectedVenueId('')
      setSuggestionId(null)

      // Refresh the page to show the new truck
      router.refresh()
    } catch {
      setError('Failed to seed truck')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Create new truck form */}
      <div className="bg-white rounded-xl p-6 border border-clay/20">
        <h2 className="text-lg font-semibold text-charcoal mb-4">
          Seed New Truck
        </h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Truck name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                placeholder="e.g. Cassia"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Cuisine type
              </label>
              <input
                type="text"
                value={cuisineType}
                onChange={(e) => setCuisineType(e.target.value)}
                className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                placeholder="e.g. Thai-inspired"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={2}
              className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber resize-none"
              placeholder="Brief description of the truck..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Photo URL
              </label>
              <input
                type="url"
                value={photoUrl}
                onChange={(e) => setPhotoUrl(e.target.value)}
                className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                placeholder="https://..."
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-charcoal mb-1">
                Website / Social URL
              </label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                placeholder="https://..."
              />
            </div>
          </div>

          {/* Default venue (optional) - for reference, not creating a session */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">
              Known location (optional, for reference)
            </label>
            {!showNewVenue ? (
              <div className="flex gap-2">
                <select
                  value={selectedVenueId}
                  onChange={(e) => setSelectedVenueId(e.target.value)}
                  className="flex-1 px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber bg-white"
                >
                  <option value="">Select a venue...</option>
                  {venues.map((venue) => (
                    <option key={venue.id} value={venue.id}>
                      {venue.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setShowNewVenue(true)}
                  className="px-4 py-2 border border-clay/30 rounded-lg text-clay hover:border-amber hover:text-amber"
                >
                  + New
                </button>
              </div>
            ) : (
              <VenueForm
                onCreated={(newVenue) => {
                  setVenues([newVenue, ...venues])
                  setSelectedVenueId(newVenue.id)
                  setShowNewVenue(false)
                }}
                onCancel={() => setShowNewVenue(false)}
              />
            )}
          </div>

          {error && (
            <div className="p-3 bg-rust/10 text-rust rounded-lg text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="p-3 bg-sage/10 text-sage rounded-lg text-sm">
              Truck seeded successfully!
            </div>
          )}

          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="w-full py-3 bg-amber text-cream rounded-lg font-semibold text-lg hover:bg-amber/90 disabled:opacity-50"
          >
            {loading ? 'Seeding...' : 'Seed Truck'}
          </button>
        </form>
      </div>

      {/* Existing unclaimed trucks */}
      {unclaimedTrucks.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold text-charcoal mb-4">
            Unclaimed Trucks ({unclaimedTrucks.length})
          </h2>
          <div className="space-y-3">
            {unclaimedTrucks.map((truck) => (
              <div
                key={truck.id}
                className="bg-white rounded-xl p-4 border border-clay/20 flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-lg bg-fern/20 flex-shrink-0 overflow-hidden">
                  {truck.photo_url ? (
                    <img
                      src={truck.photo_url}
                      alt={truck.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-clay">
                      <TruckIcon size="md" />
                    </div>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-charcoal truncate">
                    {truck.name}
                  </p>
                  {truck.cuisine_type && (
                    <p className="text-sm text-clay">{truck.cuisine_type}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => copyClaimLink(truck.id)}
                    className="px-3 py-1 border border-clay/30 text-clay rounded text-sm font-medium hover:border-amber hover:text-amber"
                  >
                    {copiedId === truck.id ? 'Copied!' : 'Copy link'}
                  </button>
                  <button
                    onClick={() => setSchedulingTruck(truck)}
                    className="px-3 py-1 bg-sage text-cream rounded text-sm font-medium hover:bg-sage/90"
                  >
                    Schedule
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Schedule Modal */}
      {schedulingTruck && (
        <ScheduleModal
          truck={schedulingTruck}
          venues={venues}
          onSuccess={() => {
            setSchedulingTruck(null)
            router.refresh()
          }}
          onClose={() => setSchedulingTruck(null)}
          onVenueCreated={(newVenue) => {
            setVenues([newVenue, ...venues])
          }}
        />
      )}
    </div>
  )
}
