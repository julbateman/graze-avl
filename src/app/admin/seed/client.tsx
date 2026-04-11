'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Truck, Venue, VenueCategory } from '@/types/database'
import { ScheduleModal } from '@/components/admin/schedule-modal'

type SeedClientProps = {
  venues: Venue[]
  unclaimedTrucks: Truck[]
}

export function SeedClient({ venues: initialVenues, unclaimedTrucks }: SeedClientProps) {
  const router = useRouter()
  const [schedulingTruck, setSchedulingTruck] = useState<Truck | null>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Form state
  const [name, setName] = useState('')
  const [cuisineType, setCuisineType] = useState('')
  const [description, setDescription] = useState('')
  const [photoUrl, setPhotoUrl] = useState('')
  const [instagramUrl, setInstagramUrl] = useState('')
  const [selectedVenueId, setSelectedVenueId] = useState<string>('')
  const [venues, setVenues] = useState(initialVenues)

  // New venue form
  const [showNewVenue, setShowNewVenue] = useState(false)
  const [newVenueName, setNewVenueName] = useState('')
  const [newVenueAddress, setNewVenueAddress] = useState('')
  const [newVenueCategory, setNewVenueCategory] = useState<VenueCategory>('other')
  const [newVenueLat, setNewVenueLat] = useState('')
  const [newVenueLng, setNewVenueLng] = useState('')
  const [locating, setLocating] = useState(false)

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser')
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setNewVenueLat(position.coords.latitude.toString())
        setNewVenueLng(position.coords.longitude.toString())
        setLocating(false)
      },
      () => {
        setError('Unable to get your location')
        setLocating(false)
      },
      { enableHighAccuracy: true }
    )
  }

  const handleCreateVenue = async () => {
    if (!newVenueName.trim()) return

    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/admin/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'venue',
          data: {
            name: newVenueName,
            address: newVenueAddress || null,
            category: newVenueCategory,
            lat: newVenueLat || null,
            lng: newVenueLng || null,
          },
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        setError(result.error || 'Failed to create venue')
        setLoading(false)
        return
      }

      // Add to venues list and select it
      setVenues([result.data as Venue, ...venues])
      setSelectedVenueId(result.data.id)
      setShowNewVenue(false)
      setNewVenueName('')
      setNewVenueAddress('')
      setNewVenueCategory('other')
      setNewVenueLat('')
      setNewVenueLng('')
    } catch {
      setError('Failed to create venue')
    } finally {
      setLoading(false)
    }
  }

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
            instagram_url: instagramUrl || null,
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

      // Reset form
      setName('')
      setCuisineType('')
      setDescription('')
      setPhotoUrl('')
      setInstagramUrl('')
      setSelectedVenueId('')

      // Refresh the page to show the new truck
      router.refresh()
    } catch {
      setError('Failed to seed truck')
    } finally {
      setLoading(false)
    }
  }

  const categories: { value: VenueCategory; label: string }[] = [
    { value: 'brewery', label: 'Brewery' },
    { value: 'park', label: 'Park' },
    { value: 'parking_lot', label: 'Parking lot' },
    { value: 'event_space', label: 'Event space' },
    { value: 'other', label: 'Other' },
  ]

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
                Instagram URL
              </label>
              <input
                type="url"
                value={instagramUrl}
                onChange={(e) => setInstagramUrl(e.target.value)}
                className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                placeholder="https://instagram.com/..."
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
              <div className="p-4 bg-cream rounded-lg border border-clay/20 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newVenueName}
                    onChange={(e) => setNewVenueName(e.target.value)}
                    placeholder="Venue name"
                    className="px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                  />
                  <select
                    value={newVenueCategory}
                    onChange={(e) => setNewVenueCategory(e.target.value as VenueCategory)}
                    className="px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber bg-white"
                  >
                    {categories.map((cat) => (
                      <option key={cat.value} value={cat.value}>
                        {cat.label}
                      </option>
                    ))}
                  </select>
                </div>
                <input
                  type="text"
                  value={newVenueAddress}
                  onChange={(e) => setNewVenueAddress(e.target.value)}
                  placeholder="Address"
                  className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                />
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={newVenueLat}
                    onChange={(e) => setNewVenueLat(e.target.value)}
                    placeholder="Latitude"
                    className="px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                  />
                  <input
                    type="text"
                    value={newVenueLng}
                    onChange={(e) => setNewVenueLng(e.target.value)}
                    placeholder="Longitude"
                    className="px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleUseLocation}
                  disabled={locating}
                  className="w-full py-2 border border-clay/30 rounded-lg text-clay hover:border-amber hover:text-amber disabled:opacity-50"
                >
                  {locating ? 'Getting location...' : newVenueLat ? '✓ Location set' : 'Use my current location'}
                </button>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowNewVenue(false)}
                    className="flex-1 py-2 border border-clay/30 rounded-lg text-clay hover:bg-clay/5"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleCreateVenue}
                    disabled={!newVenueName.trim() || loading}
                    className="flex-1 py-2 bg-sage text-cream rounded-lg font-semibold hover:bg-sage/90 disabled:opacity-50"
                  >
                    Create Venue
                  </button>
                </div>
              </div>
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
                    <div className="w-full h-full flex items-center justify-center text-xl">
                      🚚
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
                    onClick={() => setSchedulingTruck(truck)}
                    className="px-3 py-1 bg-sage text-cream rounded text-sm font-medium hover:bg-sage/90"
                  >
                    Schedule
                  </button>
                  <span className="text-xs text-amber bg-amber/10 px-2 py-1 rounded">
                    Unclaimed
                  </span>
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
