'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { VenuePicker } from './venue-picker'
import type { Truck, TruckSession, Venue } from '@/types/database'

type SessionWithVenue = TruckSession & { venue: Venue | null }

type GoLiveModalProps = {
  truck: Truck
  onSuccess: (session: SessionWithVenue) => void
  onClose: () => void
}

type Step = 'venue' | 'time' | 'note'

export function GoLiveModal({ truck, onSuccess, onClose }: GoLiveModalProps) {
  const supabase = createClient()
  const [step, setStep] = useState<Step>('venue')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null)
  const [endTime, setEndTime] = useState<string>('')
  const [customTimeInput, setCustomTimeInput] = useState<string>('')
  const [note, setNote] = useState('')

  // Default end time options (hours from now)
  const endTimeOptions = [2, 3, 4, 6]

  const handleVenueSelect = (venue: Venue) => {
    setSelectedVenue(venue)
    setStep('time')
  }

  const handleTimeSelect = (hours: number) => {
    const end = new Date()
    end.setHours(end.getHours() + hours)
    setEndTime(end.toISOString())
    setCustomTimeInput('') // Clear custom input when preset selected
    setStep('note')
  }

  const handleCustomTime = (time: string) => {
    setCustomTimeInput(time)
    if (!time) {
      setEndTime('')
      return
    }
    // time is in HH:mm format, create a date for today at that time
    const [hours, minutes] = time.split(':').map(Number)
    const end = new Date()
    end.setHours(hours, minutes, 0, 0)
    // If the time is in the past, assume tomorrow
    const isTomorrow = end < new Date()
    if (isTomorrow) {
      end.setDate(end.getDate() + 1)
    }
    setEndTime(end.toISOString())
  }

  const isCustomTimeTomorrow = () => {
    if (!customTimeInput || !endTime) return false
    const endDate = new Date(endTime)
    const today = new Date()
    return endDate.getDate() !== today.getDate()
  }

  const handleGoLive = async () => {
    if (!selectedVenue || !endTime) return

    // Validate end time is in the future
    if (new Date(endTime) <= new Date()) {
      setError('End time must be in the future')
      return
    }

    setLoading(true)
    setError(null)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any

    // Check for existing live session
    const { data: existingSession } = await client
      .from('truck_sessions')
      .select('id')
      .eq('truck_id', truck.id)
      .eq('status', 'live')
      .single()

    if (existingSession) {
      setError('This truck already has an active session. Please end it first.')
      setLoading(false)
      return
    }

    const now = new Date().toISOString()

    // Create the session
    const { data: sessionData, error: sessionError } = await client
      .from('truck_sessions')
      .insert({
        truck_id: truck.id,
        venue_id: selectedVenue.id,
        status: 'live',
        note: note || null,
        starts_at: now,
        ends_at: endTime,
        went_live_at: now,
      })
      .select('*, venue:venues(*)')
      .single()

    if (sessionError) {
      setError(sessionError.message)
      setLoading(false)
      return
    }

    // Update venue appearance count and last_active_at
    try {
      await client
        .from('venues')
        .update({
          appearance_count: (selectedVenue.appearance_count || 0) + 1,
          last_active_at: now,
        })
        .eq('id', selectedVenue.id)
    } catch (err) {
      // Non-critical - session created successfully, just log venue update failure
      console.error('Failed to update venue stats:', err)
    }

    onSuccess(sessionData as SessionWithVenue)
  }

  const formatEndTime = (iso: string) => {
    return new Date(iso).toLocaleTimeString([], {
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-charcoal/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-cream rounded-t-2xl sm:rounded-2xl w-full sm:max-w-md max-h-[85vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-cream border-b border-clay/20 px-4 py-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-charcoal">
            {step === 'venue' && 'Where are you?'}
            {step === 'time' && 'How long?'}
            {step === 'note' && 'Add a note (optional)'}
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

        <div className="p-4">
          {error && (
            <div className="mb-4 p-3 bg-rust/10 text-rust rounded-lg text-sm">
              {error}
            </div>
          )}

          {/* Step 1: Venue selection */}
          {step === 'venue' && (
            <VenuePicker onSelect={handleVenueSelect} />
          )}

          {/* Step 2: End time selection */}
          {step === 'time' && selectedVenue && (
            <div>
              <p className="text-sm text-clay mb-4">
                At <span className="font-semibold text-charcoal">{selectedVenue.name}</span>
              </p>

              <div className="grid grid-cols-2 gap-3 mb-4">
                {endTimeOptions.map((hours) => {
                  const end = new Date()
                  end.setHours(end.getHours() + hours)
                  return (
                    <button
                      key={hours}
                      onClick={() => handleTimeSelect(hours)}
                      className="py-3 px-4 bg-cream border border-clay/30 rounded-lg hover:border-amber text-center"
                    >
                      <span className="block font-semibold text-charcoal">
                        {hours} hours
                      </span>
                      <span className="text-sm text-clay">
                        until {end.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                      </span>
                    </button>
                  )
                })}
              </div>

              <div className="border-t border-clay/20 pt-4">
                <label className="block text-sm font-medium text-charcoal mb-2">
                  Or pick a specific time:
                </label>
                <div className="flex gap-3">
                  <input
                    type="time"
                    value={customTimeInput}
                    onChange={(e) => handleCustomTime(e.target.value)}
                    className="flex-1 px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                  />
                  <button
                    onClick={() => endTime && setStep('note')}
                    disabled={!endTime}
                    className="px-4 py-2 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90 disabled:opacity-50"
                  >
                    Next
                  </button>
                </div>
                {customTimeInput && endTime && (
                  <p className="mt-2 text-sm text-clay">
                    Until{' '}
                    <span className="font-semibold text-charcoal">
                      {formatEndTime(endTime)}
                    </span>
                    {isCustomTimeTomorrow() && (
                      <span className="text-amber"> (tomorrow)</span>
                    )}
                  </p>
                )}
              </div>

              <button
                onClick={() => setStep('venue')}
                className="mt-4 text-sm text-clay hover:text-charcoal"
              >
                &lt; Change venue
              </button>
            </div>
          )}

          {/* Step 3: Optional note */}
          {step === 'note' && selectedVenue && endTime && (
            <div>
              <div className="bg-fern/10 rounded-lg p-3 mb-4">
                <p className="text-sm text-charcoal">
                  <span className="font-semibold">{selectedVenue.name}</span>
                  <br />
                  <span className="text-clay">until {formatEndTime(endTime)}</span>
                </p>
              </div>

              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Limited menu today, Cash only, New special..."
                rows={3}
                className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber resize-none mb-4"
              />

              <button
                onClick={handleGoLive}
                disabled={loading}
                className="w-full py-3 bg-amber text-cream rounded-lg font-semibold text-lg hover:bg-amber/90 disabled:opacity-50"
              >
                {loading ? 'Going live...' : 'Go Live!'}
              </button>

              <button
                onClick={() => setStep('time')}
                className="w-full mt-3 text-sm text-clay hover:text-charcoal"
              >
                &lt; Change time
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
