'use client'

import { useState } from 'react'
import type { Truck, Venue, VenueCategory } from '@/types/database'

type ScheduleModalProps = {
  truck: Truck
  venues: Venue[]
  onSuccess: () => void
  onClose: () => void
  onVenueCreated: (venue: Venue) => void
}

type Mode = 'live' | 'scheduled'

export function ScheduleModal({
  truck,
  venues,
  onSuccess,
  onClose,
  onVenueCreated,
}: ScheduleModalProps) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [locating, setLocating] = useState(false)

  const [mode, setMode] = useState<Mode>('live')
  const [selectedVenueId, setSelectedVenueId] = useState<string>('')
  const [endTime, setEndTime] = useState<string>('')
  const [customEndTime, setCustomEndTime] = useState<string>('')
  const [startDate, setStartDate] = useState<string>('')
  const [startTime, setStartTime] = useState<string>('')
  const [note, setNote] = useState('')

  // New venue form
  const [showNewVenue, setShowNewVenue] = useState(false)
  const [newVenueName, setNewVenueName] = useState('')
  const [newVenueAddress, setNewVenueAddress] = useState('')
  const [newVenueCategory, setNewVenueCategory] = useState<VenueCategory>('other')
  const [newVenueLat, setNewVenueLat] = useState('')
  const [newVenueLng, setNewVenueLng] = useState('')

  const endTimeOptions = [2, 3, 4, 6]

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

      const newVenue = result.data as Venue
      onVenueCreated(newVenue)
      setSelectedVenueId(newVenue.id)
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

  const handleEndTimeSelect = (hours: number) => {
    const end = new Date()
    if (mode === 'scheduled' && startDate && startTime) {
      const [year, month, day] = startDate.split('-').map(Number)
      const [hour, minute] = startTime.split(':').map(Number)
      end.setFullYear(year, month - 1, day)
      end.setHours(hour, minute, 0, 0)
    }
    end.setHours(end.getHours() + hours)
    setEndTime(end.toISOString())
    setCustomEndTime('')
  }

  const handleCustomEndTime = (time: string) => {
    setCustomEndTime(time)
    if (!time) {
      setEndTime('')
      return
    }

    const [hours, minutes] = time.split(':').map(Number)
    const end = new Date()

    if (mode === 'scheduled' && startDate) {
      const [year, month, day] = startDate.split('-').map(Number)
      end.setFullYear(year, month - 1, day)
    }

    end.setHours(hours, minutes, 0, 0)

    // If time is in the past, assume tomorrow (for live mode)
    if (mode === 'live' && end < new Date()) {
      end.setDate(end.getDate() + 1)
    }

    setEndTime(end.toISOString())
  }

  const handleSubmit = async () => {
    if (!selectedVenueId || !endTime) return

    setLoading(true)
    setError(null)

    try {
      let startsAt: string

      if (mode === 'live') {
        startsAt = new Date().toISOString()
      } else {
        if (!startDate || !startTime) {
          setError('Please select a start date and time')
          setLoading(false)
          return
        }
        const [year, month, day] = startDate.split('-').map(Number)
        const [hour, minute] = startTime.split(':').map(Number)
        const start = new Date()
        start.setFullYear(year, month - 1, day)
        start.setHours(hour, minute, 0, 0)
        startsAt = start.toISOString()
      }

      const response = await fetch('/api/admin/seed', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'session',
          data: {
            truck_id: truck.id,
            venue_id: selectedVenueId,
            starts_at: startsAt,
            ends_at: endTime,
            note: note || null,
            go_live_now: mode === 'live',
          },
        }),
      })

      const result = await response.json()

      if (!response.ok) {
        setError(result.error || 'Failed to create session')
        setLoading(false)
        return
      }

      onSuccess()
    } catch {
      setError('Failed to create session')
    } finally {
      setLoading(false)
    }
  }

  const formatEndTime = (iso: string) => {
    return new Date(iso).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  const formatEndDate = (iso: string) => {
    const date = new Date(iso)
    const today = new Date()
    if (date.toDateString() !== today.toDateString()) {
      return date.toLocaleDateString([], { month: 'short', day: 'numeric' })
    }
    return ''
  }

  // Get today's date in YYYY-MM-DD format for min date
  const today = new Date().toISOString().split('T')[0]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-charcoal/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-cream rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-cream border-b border-clay/20 px-4 py-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-charcoal">
            Schedule {truck.name}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-clay hover:text-charcoal"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="p-4 space-y-6">
          {error && (
            <div className="p-3 bg-rust/10 text-rust rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Mode toggle */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              When?
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setMode('live')}
                className={`flex-1 py-2.5 rounded-lg font-semibold transition-colors ${
                  mode === 'live'
                    ? 'bg-sage text-cream'
                    : 'bg-white border border-clay/30 text-clay hover:border-sage'
                }`}
              >
                Go Live Now
              </button>
              <button
                type="button"
                onClick={() => setMode('scheduled')}
                className={`flex-1 py-2.5 rounded-lg font-semibold transition-colors ${
                  mode === 'scheduled'
                    ? 'bg-amber text-cream'
                    : 'bg-white border border-clay/30 text-clay hover:border-amber'
                }`}
              >
                Schedule for Later
              </button>
            </div>
          </div>

          {/* Start date/time (for scheduled mode) */}
          {mode === 'scheduled' && (
            <div>
              <label className="block text-sm font-medium text-charcoal mb-2">
                Start date & time
              </label>
              <div className="flex gap-2">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  min={today}
                  className="flex-1 px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                />
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="flex-1 px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                />
              </div>
            </div>
          )}

          {/* Venue selector */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              Venue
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
              <div className="p-4 bg-white rounded-lg border border-clay/20 space-y-3">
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

          {/* End time selector */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              End time
            </label>
            <div className="grid grid-cols-4 gap-2 mb-3">
              {endTimeOptions.map((hours) => (
                <button
                  key={hours}
                  type="button"
                  onClick={() => handleEndTimeSelect(hours)}
                  className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                    endTime && !customEndTime &&
                    Math.abs(new Date(endTime).getTime() - (Date.now() + hours * 3600000)) < 60000
                      ? 'bg-amber text-cream'
                      : 'bg-white border border-clay/30 text-clay hover:border-amber'
                  }`}
                >
                  {hours}h
                </button>
              ))}
            </div>
            <div className="flex gap-2 items-center">
              <input
                type="time"
                value={customEndTime}
                onChange={(e) => handleCustomEndTime(e.target.value)}
                className="flex-1 px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                placeholder="Or pick a time"
              />
              {endTime && (
                <span className="text-sm text-clay">
                  Until {formatEndTime(endTime)}
                  {formatEndDate(endTime) && ` (${formatEndDate(endTime)})`}
                </span>
              )}
            </div>
          </div>

          {/* Note */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-2">
              Note (optional)
            </label>
            <textarea
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Limited menu, Cash only..."
              rows={2}
              className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber resize-none"
            />
          </div>

          {/* Submit */}
          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-2.5 border border-clay/30 rounded-lg font-semibold text-clay hover:bg-clay/5"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading || !selectedVenueId || !endTime}
              className={`flex-1 py-2.5 rounded-lg font-semibold disabled:opacity-50 ${
                mode === 'live'
                  ? 'bg-sage text-cream hover:bg-sage/90'
                  : 'bg-amber text-cream hover:bg-amber/90'
              }`}
            >
              {loading
                ? 'Creating...'
                : mode === 'live'
                  ? 'Go Live!'
                  : 'Schedule'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
