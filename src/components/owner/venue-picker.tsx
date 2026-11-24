'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Venue, VenueCategory } from '@/types/database'

type VenuePickerProps = {
  onSelect: (venue: Venue) => void
}

export function VenuePicker({ onSelect }: VenuePickerProps) {
  const supabase = createClient()
  const [recentVenues, setRecentVenues] = useState<Venue[]>([])
  const [popularVenues, setPopularVenues] = useState<Venue[]>([])
  const [searchResults, setSearchResults] = useState<Venue[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)

  const loadVenues = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any

    // Get user's truck
    const { data: truckData } = await client
      .from('trucks')
      .select('id')
      .eq('owner_id', user.id)
      .single()

    // Get venues from user's recent sessions (if they have a truck)
    if (truckData?.id) {
      const { data: sessions } = await client
        .from('truck_sessions')
        .select('venue_id')
        .eq('truck_id', truckData.id)
        .not('venue_id', 'is', null)
        .order('created_at', { ascending: false })
        .limit(10)

      if (sessions && sessions.length > 0) {
        const venueIds = [...new Set(sessions.map((s: { venue_id: string }) => s.venue_id).filter(Boolean))]
        const { data: venues } = await client
          .from('venues')
          .select('*')
          .in('id', venueIds.slice(0, 5))
          .eq('hidden', false)

        if (venues) {
          setRecentVenues(venues as Venue[])
        }
      }
    }

    // Always load popular venues
    const { data: popular } = await client
      .from('venues')
      .select('*')
      .eq('hidden', false)
      .order('appearance_count', { ascending: false })
      .limit(10)

    if (popular) {
      setPopularVenues(popular as Venue[])
    }

    setLoading(false)
  }

  const searchVenues = async (query: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any)
      .from('venues')
      .select('*')
      .eq('hidden', false)
      .ilike('name', `%${query}%`)
      .limit(10)

    if (data) {
      setSearchResults(data as Venue[])
    }
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch; state is set after await
    loadVenues()
  }, [])

  useEffect(() => {
    if (search.length >= 2) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- async fetch; state is set after await
      searchVenues(search)
    } else {
      setSearchResults([])
    }
  }, [search])

  if (showCreate) {
    return (
      <CreateVenueForm
        onSuccess={onSelect}
        onCancel={() => setShowCreate(false)}
        initialName={search}
      />
    )
  }

  return (
    <div>
      {/* Search */}
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search venues..."
        className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber mb-4"
      />

      {/* Recent venues */}
      {!search && recentVenues.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-medium text-clay mb-2">Recent venues</h3>
          <div className="space-y-2">
            {recentVenues.map((venue) => (
              <VenueButton key={venue.id} venue={venue} onClick={() => onSelect(venue)} />
            ))}
          </div>
        </div>
      )}

      {/* Popular venues (always shown when not searching) */}
      {!search && popularVenues.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-medium text-clay mb-2">
            {recentVenues.length > 0 ? 'Other popular venues' : 'Popular venues'}
          </h3>
          <div className="space-y-2">
            {popularVenues
              .filter(v => !recentVenues.some(r => r.id === v.id))
              .map((venue) => (
                <VenueButton key={venue.id} venue={venue} onClick={() => onSelect(venue)} />
              ))}
          </div>
        </div>
      )}

      {/* Search results */}
      {search && searchResults.length > 0 && (
        <div className="mb-4">
          <h3 className="text-sm font-medium text-clay mb-2">Search results</h3>
          <div className="space-y-2">
            {searchResults.map((venue) => (
              <VenueButton key={venue.id} venue={venue} onClick={() => onSelect(venue)} />
            ))}
          </div>
        </div>
      )}

      {/* No results message */}
      {search && search.length >= 2 && searchResults.length === 0 && (
        <p className="text-sm text-clay mb-4">
          No venues found for &quot;{search}&quot;
        </p>
      )}

      {/* Create new venue */}
      <button
        onClick={() => setShowCreate(true)}
        className="w-full py-3 border-2 border-dashed border-clay/30 rounded-lg text-clay hover:border-amber hover:text-amber"
      >
        + Create new venue
      </button>
    </div>
  )
}

function VenueButton({ venue, onClick }: { venue: Venue; onClick: () => void }) {
  const categoryIcons: Record<string, string> = {
    brewery: '🍺',
    park: '🌳',
    parking_lot: '🅿️',
    event_space: '🎪',
    other: '📍',
  }

  return (
    <button
      onClick={onClick}
      className="w-full p-3 bg-white border border-clay/20 rounded-lg text-left hover:border-amber"
    >
      <div className="flex items-center gap-3">
        <span className="text-xl">
          {categoryIcons[venue.category || 'other']}
        </span>
        <div className="flex-1 min-w-0">
          <p className="font-medium text-charcoal truncate">{venue.name}</p>
          {venue.address && (
            <p className="text-sm text-clay truncate">{venue.address}</p>
          )}
        </div>
        <span className="text-sm text-clay">
          {venue.appearance_count || 0} visits
        </span>
      </div>
    </button>
  )
}

type CreateVenueFormProps = {
  onSuccess: (venue: Venue) => void
  onCancel: () => void
  initialName?: string
}

function CreateVenueForm({ onSuccess, onCancel, initialName = '' }: CreateVenueFormProps) {
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState(initialName)
  const [address, setAddress] = useState('')
  const [category, setCategory] = useState<VenueCategory>('other')
  const [lat, setLat] = useState<number | null>(null)
  const [lng, setLng] = useState<number | null>(null)

  const categories: { value: VenueCategory; label: string }[] = [
    { value: 'brewery', label: 'Brewery' },
    { value: 'park', label: 'Park' },
    { value: 'parking_lot', label: 'Parking lot' },
    { value: 'event_space', label: 'Event space' },
    { value: 'other', label: 'Other' },
  ]

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser')
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude)
        setLng(position.coords.longitude)
        setLocating(false)
      },
      (err) => {
        setError('Unable to get your location')
        setLocating(false)
      }
    )
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError('Not authenticated')
      setLoading(false)
      return
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error: insertError } = await (supabase as any)
      .from('venues')
      .insert({
        name,
        address: address || null,
        category,
        lat,
        lng,
        created_by: user.id,
      })
      .select()
      .single()

    if (insertError) {
      setError(insertError.message)
      setLoading(false)
      return
    }

    onSuccess(data as Venue)
  }

  return (
    <form onSubmit={handleSubmit}>
      <h3 className="text-lg font-semibold text-charcoal mb-4">Create new venue</h3>

      {error && (
        <div className="mb-4 p-3 bg-rust/10 text-rust rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Venue name *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
            placeholder="e.g. Burial Beer Co."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Category
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as VenueCategory)}
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber bg-white"
          >
            {categories.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Address
          </label>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
            placeholder="Enter address"
          />
        </div>

        <button
          type="button"
          onClick={handleUseLocation}
          disabled={locating}
          className="w-full py-2 border border-clay/30 rounded-lg text-clay hover:border-amber hover:text-amber disabled:opacity-50"
        >
          {locating ? 'Getting location...' : lat ? '✓ Location set' : 'Use my current location'}
        </button>
      </div>

      <div className="flex gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2.5 border border-clay/30 rounded-lg font-semibold text-clay hover:bg-clay/5"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="flex-1 py-2.5 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90 disabled:opacity-50"
        >
          {loading ? 'Creating...' : 'Create Venue'}
        </button>
      </div>
    </form>
  )
}
