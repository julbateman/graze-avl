'use client'

import { useState, useEffect, useRef } from 'react'
import type { Venue, VenueCategory } from '@/types/database'

type VenueFormProps = {
  venue?: Venue // If provided, edit mode
  onCreated: (venue: Venue) => void
  onCancel: () => void
}

type GeocodingResult = {
  id: string
  place_name: string
  center: [number, number] // [lng, lat]
}

const categories: { value: VenueCategory; label: string }[] = [
  { value: 'brewery', label: 'Brewery' },
  { value: 'park', label: 'Park' },
  { value: 'parking_lot', label: 'Parking lot' },
  { value: 'event_space', label: 'Event space' },
  { value: 'other', label: 'Other' },
]

export function VenueForm({ venue, onCreated, onCancel }: VenueFormProps) {
  const isEditMode = !!venue

  const [name, setName] = useState(venue?.name || '')
  const [category, setCategory] = useState<VenueCategory>(venue?.category || 'other')
  const [address, setAddress] = useState(venue?.address || '')
  const [lat, setLat] = useState<number | null>(venue?.lat ?? null)
  const [lng, setLng] = useState<number | null>(venue?.lng ?? null)
  const [loading, setLoading] = useState(false)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Geocoding state
  const [searchQuery, setSearchQuery] = useState(venue?.address || '')
  const [suggestions, setSuggestions] = useState<GeocodingResult[]>([])
  const [showSuggestions, setShowSuggestions] = useState(false)
  const [searching, setSearching] = useState(false)
  const debounceRef = useRef<NodeJS.Timeout | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  // Debounced geocoding search
  useEffect(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }

    if (!searchQuery || searchQuery.length < 3) {
      setSuggestions([])
      return
    }

    debounceRef.current = setTimeout(async () => {
      setSearching(true)
      try {
        const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN
        const res = await fetch(
          `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(searchQuery)}.json?` +
          `access_token=${token}&` +
          `proximity=-82.5515,35.5951&` + // Asheville center for relevance
          `country=US&limit=5`
        )
        const data = await res.json()
        setSuggestions(data.features || [])
        setShowSuggestions(true)
      } catch {
        console.error('Geocoding error')
      } finally {
        setSearching(false)
      }
    }, 300)

    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [searchQuery])

  // Close suggestions when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (inputRef.current && !inputRef.current.contains(e.target as Node)) {
        setShowSuggestions(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSelectSuggestion = (result: GeocodingResult) => {
    setAddress(result.place_name)
    setSearchQuery(result.place_name)
    setLng(result.center[0])
    setLat(result.center[1])
    setSuggestions([])
    setShowSuggestions(false)
  }

  const handleUseLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser')
      return
    }

    setLocating(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLat(position.coords.latitude)
        setLng(position.coords.longitude)
        setLocating(false)
      },
      () => {
        setError('Unable to get your location')
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 10000 }
    )
  }

  const handleSubmit = async () => {
    if (!name.trim()) {
      setError('Venue name is required')
      return
    }

    setLoading(true)
    setError(null)

    try {
      const endpoint = isEditMode ? '/api/admin/venues' : '/api/admin/seed'
      const body = isEditMode
        ? {
            id: venue.id,
            name: name.trim(),
            address: address || null,
            category,
            lat,
            lng,
          }
        : {
            type: 'venue',
            data: {
              name: name.trim(),
              address: address || null,
              category,
              lat,
              lng,
            },
          }

      const response = await fetch(endpoint, {
        method: isEditMode ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })

      const result = await response.json()

      if (!response.ok) {
        setError(result.error || `Failed to ${isEditMode ? 'update' : 'create'} venue`)
        setLoading(false)
        return
      }

      onCreated(result.data as Venue)
    } catch {
      setError(`Failed to ${isEditMode ? 'update' : 'create'} venue`)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-4 bg-cream rounded-lg border border-clay/20 space-y-4">
      <h3 className="font-semibold text-charcoal">
        {isEditMode ? 'Edit Venue' : 'Add New Venue'}
      </h3>

      {/* Name and Category */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-clay mb-1">Name *</label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Venue name"
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-medium text-clay mb-1">Category</label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value as VenueCategory)}
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber bg-white text-sm"
          >
            {categories.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Location Methods */}
      <div className="space-y-3">
        <label className="block text-xs font-medium text-clay">Location</label>

        {/* Method 1: Use current location */}
        <button
          type="button"
          onClick={handleUseLocation}
          disabled={locating}
          className="w-full py-2.5 border border-sage/50 rounded-lg text-sage font-medium hover:bg-sage/5 disabled:opacity-50 flex items-center justify-center gap-2"
        >
          {locating ? (
            <>
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Getting location...
            </>
          ) : (
            <>
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              Use my current location
            </>
          )}
        </button>

        <div className="flex items-center gap-2 text-xs text-clay">
          <div className="flex-1 h-px bg-clay/20" />
          <span>or</span>
          <div className="flex-1 h-px bg-clay/20" />
        </div>

        {/* Method 2: Search address */}
        <div className="relative" ref={inputRef}>
          <label className="block text-xs font-medium text-clay mb-1">Search address</label>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value)
              // Clear coordinates if user is typing a new search
              if (lat && lng) {
                setLat(null)
                setLng(null)
                setAddress('')
              }
            }}
            onFocus={() => suggestions.length > 0 && setShowSuggestions(true)}
            placeholder="Type an address..."
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber text-sm"
          />
          {searching && (
            <div className="absolute right-3 top-7">
              <svg className="animate-spin w-4 h-4 text-clay" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
            </div>
          )}

          {/* Suggestions dropdown */}
          {showSuggestions && suggestions.length > 0 && (
            <div className="absolute z-50 w-full mt-1 bg-white border border-clay/20 rounded-lg shadow-lg max-h-48 overflow-y-auto">
              {suggestions.map((result) => (
                <button
                  key={result.id}
                  type="button"
                  onClick={() => handleSelectSuggestion(result)}
                  className="w-full px-3 py-2 text-left text-sm hover:bg-cream border-b border-clay/10 last:border-b-0"
                >
                  {result.place_name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Show resolved coordinates */}
      {lat !== null && lng !== null && (
        <div className="p-3 bg-sage/10 rounded-lg border border-sage/20">
          <div className="flex items-center gap-2 text-sage text-sm font-medium mb-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
            Location set
          </div>
          <div className="text-xs text-clay font-mono">
            {lat.toFixed(6)}, {lng.toFixed(6)}
          </div>
          {address && (
            <div className="text-xs text-clay mt-1 truncate">
              {address}
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="p-3 bg-rust/10 text-rust rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-2">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2 border border-clay/30 rounded-lg text-clay hover:bg-clay/5"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={handleSubmit}
          disabled={!name.trim() || loading}
          className="flex-1 py-2 bg-sage text-cream rounded-lg font-semibold hover:bg-sage/90 disabled:opacity-50"
        >
          {loading
            ? (isEditMode ? 'Saving...' : 'Creating...')
            : (isEditMode ? 'Save Changes' : 'Create Venue')}
        </button>
      </div>
    </div>
  )
}
