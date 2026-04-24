'use client'

import { useState } from 'react'
import { VenuePicker } from './venue-picker'
import type { Truck, Venue, TruckSchedule } from '@/types/database'

type ScheduleWithVenue = TruckSchedule & { venue: Venue | null }

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

type Props = {
  truck: Truck
  initialSchedules: ScheduleWithVenue[]
}

export function ScheduleManager({ truck, initialSchedules }: Props) {
  const [schedules, setSchedules] = useState<ScheduleWithVenue[]>(initialSchedules)
  const [showAddForm, setShowAddForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [step, setStep] = useState<'venue' | 'details'>('venue')
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null)
  const [formDays, setFormDays] = useState<number[]>([])
  const [formStart, setFormStart] = useState('11:00')
  const [formEnd, setFormEnd] = useState('15:00')

  const resetForm = () => {
    setStep('venue')
    setSelectedVenue(null)
    setFormDays([])
    setFormStart('11:00')
    setFormEnd('15:00')
    setError(null)
  }

  const handleVenueSelect = (venue: Venue) => {
    setSelectedVenue(venue)
    setStep('details')
  }

  const handleAddSchedule = async () => {
    if (formDays.length === 0) {
      setError('Select at least one day')
      return
    }
    if (!selectedVenue) {
      setError('Select a venue')
      return
    }

    setSaving(true)
    setError(null)

    const res = await fetch('/api/owner/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        truck_id: truck.id,
        venue_id: selectedVenue.id,
        days: formDays,
        start_time: formStart,
        end_time: formEnd,
      }),
    })

    const json = await res.json()
    if (!res.ok) {
      setError(json.error)
      setSaving(false)
      return
    }

    setSchedules((prev) => [...prev, ...json.schedules])
    setShowAddForm(false)
    resetForm()
    setSaving(false)
  }

  const handleDeleteSchedule = async (scheduleId: string) => {
    setDeleting(scheduleId)
    try {
      const response = await fetch('/api/owner/schedules', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ schedule_id: scheduleId, truck_id: truck.id }),
      })
      if (response.ok) {
        setSchedules((prev) => prev.filter((s) => s.id !== scheduleId))
      }
    } catch (err) {
      console.error('Failed to delete schedule:', err)
    } finally {
      setDeleting(null)
    }
  }

  const formatTime = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    const ampm = h >= 12 ? 'pm' : 'am'
    const hour = h % 12 || 12
    return `${hour}:${m.toString().padStart(2, '0')}${ampm}`
  }

  // Group schedules by day for display
  const schedulesByDay = schedules.reduce(
    (acc, schedule) => {
      const day = schedule.day_of_week
      if (!acc[day]) acc[day] = []
      acc[day].push(schedule)
      return acc
    },
    {} as Record<number, ScheduleWithVenue[]>
  )

  return (
    <div className="bg-white rounded-xl border border-clay/20 p-4">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-semibold text-charcoal">Weekly Schedule</h2>
        {!showAddForm && (
          <button
            onClick={() => setShowAddForm(true)}
            className="text-sm text-amber hover:text-amber/80"
          >
            + Add
          </button>
        )}
      </div>

      {/* Existing schedules */}
      {schedules.length > 0 ? (
        <div className="space-y-2 mb-4">
          {DAYS_FULL.map((dayName, dayIndex) => {
            const daySchedules = schedulesByDay[dayIndex]
            if (!daySchedules || daySchedules.length === 0) return null

            return (
              <div key={dayIndex} className="space-y-1">
                {daySchedules.map((schedule) => (
                  <div
                    key={schedule.id}
                    className="flex items-center justify-between bg-fern/5 rounded-lg px-3 py-2"
                  >
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-semibold text-charcoal">
                        {dayName}
                      </span>
                      <span className="text-sm text-clay ml-2">
                        {formatTime(schedule.start_time)} – {formatTime(schedule.end_time)}
                      </span>
                      {schedule.venue && (
                        <span className="text-sm text-clay ml-2 truncate">
                          @ {schedule.venue.name}
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() => handleDeleteSchedule(schedule.id)}
                      disabled={deleting === schedule.id}
                      className="text-xs text-rust hover:text-rust/80 disabled:opacity-50 ml-2 flex-shrink-0"
                    >
                      {deleting === schedule.id ? '...' : 'Remove'}
                    </button>
                  </div>
                ))}
              </div>
            )
          })}
        </div>
      ) : (
        !showAddForm && (
          <p className="text-sm text-clay mb-4">
            No recurring schedule set. Add your regular hours so customers know when to expect you.
          </p>
        )
      )}

      {/* Add form */}
      {showAddForm && (
        <div className="bg-cream border border-clay/20 rounded-xl p-4 space-y-4">
          {error && <p className="text-sm text-rust">{error}</p>}

          {step === 'venue' && (
            <>
              <p className="text-sm font-medium text-charcoal mb-2">
                Where do you usually set up?
              </p>
              <VenuePicker onSelect={handleVenueSelect} />
              <button
                onClick={() => {
                  setShowAddForm(false)
                  resetForm()
                }}
                className="w-full py-2 border border-clay/30 rounded-lg text-sm text-clay hover:bg-clay/5 mt-4"
              >
                Cancel
              </button>
            </>
          )}

          {step === 'details' && selectedVenue && (
            <>
              <div className="bg-fern/10 rounded-lg px-3 py-2 mb-2">
                <p className="text-sm text-charcoal">
                  <span className="font-semibold">{selectedVenue.name}</span>
                </p>
                <button
                  onClick={() => setStep('venue')}
                  className="text-xs text-amber hover:text-amber/80"
                >
                  Change venue
                </button>
              </div>

              {/* Days */}
              <div>
                <p className="text-sm font-medium text-charcoal mb-2">
                  Which days?
                </p>
                <div className="flex gap-1.5 flex-wrap">
                  {DAYS.map((day, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setFormDays((prev) =>
                          prev.includes(i) ? prev.filter((d) => d !== i) : [...prev, i]
                        )
                      }
                      className={`px-3 py-1.5 rounded-lg text-sm font-semibold border transition-colors ${
                        formDays.includes(i)
                          ? 'bg-amber text-cream border-amber'
                          : 'bg-cream border-clay/30 text-clay hover:border-amber'
                      }`}
                    >
                      {day}
                    </button>
                  ))}
                </div>
              </div>

              {/* Times */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-sm font-medium text-charcoal mb-1">Opens</p>
                  <input
                    type="time"
                    value={formStart}
                    onChange={(e) => setFormStart(e.target.value)}
                    className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber text-sm"
                  />
                </div>
                <div>
                  <p className="text-sm font-medium text-charcoal mb-1">Closes</p>
                  <input
                    type="time"
                    value={formEnd}
                    onChange={(e) => setFormEnd(e.target.value)}
                    className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber text-sm"
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setShowAddForm(false)
                    resetForm()
                  }}
                  className="flex-1 py-2 border border-clay/30 rounded-lg text-sm text-clay hover:bg-clay/5"
                >
                  Cancel
                </button>
                <button
                  onClick={handleAddSchedule}
                  disabled={saving}
                  className="flex-1 py-2 bg-amber text-cream rounded-lg text-sm font-semibold hover:bg-amber/90 disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Schedule'}
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
