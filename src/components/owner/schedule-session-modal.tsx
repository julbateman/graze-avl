'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { VenuePicker } from './venue-picker'
import type { Truck, TruckSession, Venue } from '@/types/database'

type SessionWithVenue = TruckSession & { venue: Venue | null }

type ScheduleSessionModalProps = {
  truck: Truck
  onSuccess: (session: SessionWithVenue) => void
  onClose: () => void
}

type Step = 'venue' | 'datetime' | 'note'

export function ScheduleSessionModal({ truck, onSuccess, onClose }: ScheduleSessionModalProps) {
  const supabase = createClient()
  const [step, setStep] = useState<Step>('venue')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null)
  const [selectedDate, setSelectedDate] = useState<string>('')
  const [startTime, setStartTime] = useState<string>('11:00')
  const [endTime, setEndTime] = useState<string>('15:00')
  const [note, setNote] = useState('')

  // Get min date (today)
  const today = new Date().toISOString().split('T')[0]

  const handleVenueSelect = (venue: Venue) => {
    setSelectedVenue(venue)
    setStep('datetime')
  }

  const handleDateTimeNext = () => {
    if (!selectedDate) {
      setError('Please select a date')
      return
    }
    if (!startTime || !endTime) {
      setError('Please select start and end times')
      return
    }
    // Validate end time is after start time
    if (startTime >= endTime) {
      setError('End time must be after start time')
      return
    }
    setError(null)
    setStep('note')
  }

  const handleSchedule = async () => {
    if (!selectedVenue || !selectedDate || !startTime || !endTime) return

    setLoading(true)
    setError(null)

    // Construct ISO timestamps
    const startsAt = new Date(`${selectedDate}T${startTime}:00`).toISOString()
    const endsAt = new Date(`${selectedDate}T${endTime}:00`).toISOString()

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any

    // Create the scheduled session
    const { data: sessionData, error: sessionError } = await client
      .from('truck_sessions')
      .insert({
        truck_id: truck.id,
        venue_id: selectedVenue.id,
        status: 'scheduled',
        note: note || null,
        starts_at: startsAt,
        ends_at: endsAt,
      })
      .select('*, venue:venues(*)')
      .single()

    if (sessionError) {
      setError(sessionError.message)
      setLoading(false)
      return
    }

    onSuccess(sessionData as SessionWithVenue)
  }

  const formatDateTime = (date: string, time: string) => {
    const d = new Date(`${date}T${time}:00`)
    return d.toLocaleDateString([], {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    }) + ' at ' + d.toLocaleTimeString([], {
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
            {step === 'venue' && 'Where will you be?'}
            {step === 'datetime' && 'When?'}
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

          {/* Step 2: Date and time selection */}
          {step === 'datetime' && selectedVenue && (
            <div>
              <p className="text-sm text-clay mb-4">
                At <span className="font-semibold text-charcoal">{selectedVenue.name}</span>
              </p>

              {/* Date picker */}
              <div className="mb-4">
                <label className="block text-sm font-medium text-charcoal mb-2">
                  Date
                </label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  min={today}
                  className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                />
              </div>

              {/* Time range */}
              <div className="grid grid-cols-2 gap-3 mb-4">
                <div>
                  <label className="block text-sm font-medium text-charcoal mb-2">
                    Start time
                  </label>
                  <input
                    type="time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-charcoal mb-2">
                    End time
                  </label>
                  <input
                    type="time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                  />
                </div>
              </div>

              <button
                onClick={handleDateTimeNext}
                disabled={!selectedDate}
                className="w-full py-3 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90 disabled:opacity-50"
              >
                Next
              </button>

              <button
                onClick={() => setStep('venue')}
                className="w-full mt-3 text-sm text-clay hover:text-charcoal"
              >
                &lt; Change venue
              </button>
            </div>
          )}

          {/* Step 3: Optional note */}
          {step === 'note' && selectedVenue && selectedDate && (
            <div>
              <div className="bg-fern/10 rounded-lg p-3 mb-4">
                <p className="text-sm text-charcoal">
                  <span className="font-semibold">{selectedVenue.name}</span>
                  <br />
                  <span className="text-clay">
                    {formatDateTime(selectedDate, startTime)} – {endTime.replace(/^(\d{2}):(\d{2})$/, (_, h, m) => {
                      const hour = parseInt(h) % 12 || 12
                      const ampm = parseInt(h) >= 12 ? 'pm' : 'am'
                      return `${hour}:${m}${ampm}`
                    })}
                  </span>
                </p>
              </div>

              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="e.g. Special event, Limited menu, Cash only..."
                rows={3}
                className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber resize-none mb-4"
              />

              <button
                onClick={handleSchedule}
                disabled={loading}
                className="w-full py-3 bg-sage text-cream rounded-lg font-semibold text-lg hover:bg-sage/90 disabled:opacity-50"
              >
                {loading ? 'Scheduling...' : 'Schedule Session'}
              </button>

              <button
                onClick={() => setStep('datetime')}
                className="w-full mt-3 text-sm text-clay hover:text-charcoal"
              >
                &lt; Change date/time
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
