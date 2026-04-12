'use client'

import { useState } from 'react'
import type { Truck, Venue, TruckSchedule } from '@/types/database'

type ScheduleWithDetails = TruckSchedule & { venue: Venue | null }
type TruckWithSchedules = Truck & { schedules: ScheduleWithDetails[] }

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

type Props = {
  trucks: TruckWithSchedules[]
  venues: Venue[]
}

export function SchedulesClient({ trucks, venues }: Props) {
  const [expandedTruck, setExpandedTruck] = useState<string | null>(null)
  const [truckSchedules, setTruckSchedules] = useState<Record<string, ScheduleWithDetails[]>>(
    Object.fromEntries(trucks.map((t) => [t.id, t.schedules]))
  )
  const [showAddForm, setShowAddForm] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Form state
  const [formVenueId, setFormVenueId] = useState(venues[0]?.id ?? '')
  const [formDays, setFormDays] = useState<number[]>([])
  const [formStart, setFormStart] = useState('11:00')
  const [formEnd, setFormEnd] = useState('15:00')

  const resetForm = () => {
    setFormVenueId(venues[0]?.id ?? '')
    setFormDays([])
    setFormStart('11:00')
    setFormEnd('15:00')
    setError(null)
  }

  const handleAddSchedule = async (truckId: string) => {
    if (formDays.length === 0) { setError('Select at least one day'); return }
    if (!formVenueId) { setError('Select a venue'); return }
    setSaving(true)
    setError(null)

    const res = await fetch('/api/admin/schedules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        truck_id: truckId,
        venue_id: formVenueId,
        days: formDays,
        start_time: formStart,
        end_time: formEnd,
      }),
    })
    const json = await res.json()
    if (!res.ok) { setError(json.error); setSaving(false); return }

    setTruckSchedules((prev) => ({
      ...prev,
      [truckId]: [...(prev[truckId] ?? []), ...json.schedules],
    }))
    setShowAddForm(null)
    resetForm()
    setSaving(false)
  }

  const handleDeleteSchedule = async (truckId: string, scheduleId: string) => {
    setDeleting(scheduleId)
    await fetch('/api/admin/schedules', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ schedule_id: scheduleId }),
    })
    setTruckSchedules((prev) => ({
      ...prev,
      [truckId]: (prev[truckId] ?? []).filter((s) => s.id !== scheduleId),
    }))
    setDeleting(null)
  }

  const formatTime = (t: string) => {
    const [h, m] = t.split(':').map(Number)
    const ampm = h >= 12 ? 'pm' : 'am'
    const hour = h % 12 || 12
    return `${hour}:${m.toString().padStart(2, '0')}${ampm}`
  }

  return (
    <div className="space-y-3">
      {trucks.map((truck) => {
        const schedules = truckSchedules[truck.id] ?? []
        const isExpanded = expandedTruck === truck.id
        const isAddingHere = showAddForm === truck.id

        return (
          <div key={truck.id} className="bg-cream border border-clay/20 rounded-xl overflow-hidden">
            {/* Truck header */}
            <button
              onClick={() => setExpandedTruck(isExpanded ? null : truck.id)}
              className="w-full flex items-center justify-between px-4 py-3 hover:bg-clay/5 transition-colors text-left"
            >
              <div className="flex items-center gap-3">
                <span className="font-semibold text-charcoal text-sm">{truck.name}</span>
                {truck.cuisine_type && (
                  <span className="text-xs text-clay">{truck.cuisine_type}</span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {schedules.length > 0 && (
                  <span className="text-xs text-sage font-medium">{schedules.length} slot{schedules.length !== 1 ? 's' : ''}</span>
                )}
                <span className="text-clay text-sm">{isExpanded ? '▲' : '▼'}</span>
              </div>
            </button>

            {/* Expanded content */}
            {isExpanded && (
              <div className="border-t border-clay/10 px-4 py-4 space-y-3">
                {/* Existing schedules */}
                {schedules.length > 0 && (
                  <div className="space-y-2">
                    {schedules.map((schedule) => (
                      <div key={schedule.id} className="flex items-center justify-between bg-fern/5 rounded-lg px-3 py-2">
                        <div>
                          <span className="text-xs font-semibold text-charcoal">
                            {DAYS_FULL[schedule.day_of_week]}
                          </span>
                          <span className="text-xs text-clay ml-2">
                            {formatTime(schedule.start_time)} – {formatTime(schedule.end_time)}
                          </span>
                          {schedule.venue && (
                            <span className="text-xs text-clay ml-2">@ {schedule.venue.name}</span>
                          )}
                        </div>
                        <button
                          onClick={() => handleDeleteSchedule(truck.id, schedule.id)}
                          disabled={deleting === schedule.id}
                          className="text-xs text-rust hover:text-rust/80 disabled:opacity-50 ml-3"
                        >
                          {deleting === schedule.id ? '…' : 'Remove'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* Add form */}
                {isAddingHere ? (
                  <div className="bg-cream border border-clay/20 rounded-xl p-4 space-y-4">
                    {error && <p className="text-xs text-rust">{error}</p>}

                    {/* Days */}
                    <div>
                      <p className="text-xs font-medium text-charcoal mb-2">Days</p>
                      <div className="flex gap-1.5 flex-wrap">
                        {DAYS.map((day, i) => (
                          <button
                            key={i}
                            onClick={() => setFormDays((prev) =>
                              prev.includes(i) ? prev.filter((d) => d !== i) : [...prev, i]
                            )}
                            className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors ${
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

                    {/* Venue */}
                    <div>
                      <p className="text-xs font-medium text-charcoal mb-1">Venue</p>
                      <select
                        value={formVenueId}
                        onChange={(e) => setFormVenueId(e.target.value)}
                        className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber text-sm bg-cream"
                      >
                        {venues.map((v) => (
                          <option key={v.id} value={v.id}>{v.name}</option>
                        ))}
                      </select>
                    </div>

                    {/* Times */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <p className="text-xs font-medium text-charcoal mb-1">Opens</p>
                        <input type="time" value={formStart} onChange={(e) => setFormStart(e.target.value)}
                          className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber text-sm" />
                      </div>
                      <div>
                        <p className="text-xs font-medium text-charcoal mb-1">Closes</p>
                        <input type="time" value={formEnd} onChange={(e) => setFormEnd(e.target.value)}
                          className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber text-sm" />
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button onClick={() => { setShowAddForm(null); resetForm() }}
                        className="flex-1 py-2 border border-clay/30 rounded-lg text-sm text-clay hover:bg-clay/5">
                        Cancel
                      </button>
                      <button onClick={() => handleAddSchedule(truck.id)} disabled={saving}
                        className="flex-1 py-2 bg-amber text-cream rounded-lg text-sm font-semibold hover:bg-amber/90 disabled:opacity-50">
                        {saving ? 'Saving…' : 'Save'}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => { setShowAddForm(truck.id); resetForm() }}
                    className="w-full py-2 border border-dashed border-clay/30 rounded-lg text-sm text-clay hover:border-amber hover:text-amber transition-colors"
                  >
                    + Add schedule slot
                  </button>
                )}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
