'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Truck, Venue } from '@/types/database'

type ActiveSession = {
  id: string
  truck: Truck
  venue: Venue
  ends_at: string
  status: string
}

export function DemoDashboard() {
  const supabase = createClient()
  const [trucks, setTrucks] = useState<Truck[]>([])
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([])
  const [loading, setLoading] = useState(true)
  const [step, setStep] = useState<'idle' | 'truck' | 'venue' | 'time' | 'going-live'>('idle')
  const [selectedTruck, setSelectedTruck] = useState<Truck | null>(null)
  const [selectedVenue, setSelectedVenue] = useState<Venue | null>(null)
  const [venues, setVenues] = useState<Venue[]>([])
  const [venueSearch, setVenueSearch] = useState('')
  const [venueResults, setVenueResults] = useState<Venue[]>([])
  const [hours, setHours] = useState(2)
  const [error, setError] = useState<string | null>(null)
  const [endingId, setEndingId] = useState<string | null>(null)

  useEffect(() => { loadData() }, [])

  useEffect(() => {
    if (venueSearch.length >= 2) searchVenues(venueSearch)
    else setVenueResults([])
  }, [venueSearch])

  const loadData = async () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c = supabase as any
    const [{ data: t }, { data: s }, { data: v }] = await Promise.all([
      c.from('trucks').select('*').eq('is_active', true).order('name'),
      c.from('truck_sessions').select('*, truck:trucks(*), venue:venues(*)').in('status', ['live', 'scheduled']).order('created_at', { ascending: false }),
      c.from('venues').select('*').order('appearance_count', { ascending: false }).limit(20),
    ])
    if (t) setTrucks(t)
    if (s) setActiveSessions(s)
    if (v) setVenues(v)
    setLoading(false)
  }

  const searchVenues = async (q: string) => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data } = await (supabase as any).from('venues').select('*').ilike('name', `%${q}%`).limit(10)
    if (data) setVenueResults(data)
  }

  const handleGoLive = async () => {
    if (!selectedTruck || !selectedVenue) return
    setStep('going-live')
    setError(null)

    const res = await fetch('/api/admin/demo-session', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ truck_id: selectedTruck.id, venue_id: selectedVenue.id, hours }),
    })
    const json = await res.json()
    if (!res.ok) { setError(json.error); setStep('time'); return }

    setActiveSessions((prev) => [json.session, ...prev])
    setSelectedTruck(null); setSelectedVenue(null); setVenueSearch(''); setHours(2); setStep('idle')
  }

  const handleEndSession = async (sessionId: string) => {
    setEndingId(sessionId)
    await fetch('/api/admin/demo-session', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_id: sessionId }),
    })
    setActiveSessions((prev) => prev.filter((s) => s.id !== sessionId))
    setEndingId(null)
  }

  const reset = () => { setStep('idle'); setSelectedTruck(null); setSelectedVenue(null); setVenueSearch(''); setError(null) }

  if (loading) return <div className="text-clay text-sm">Loading...</div>

  return (
    <div className="space-y-8">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-charcoal">Active sessions</h2>
          {activeSessions.filter(s => s.status === 'live').length > 0 && (
            <span className="flex items-center gap-1.5 text-xs font-semibold text-sage">
              <span className="w-1.5 h-1.5 bg-sage rounded-full animate-pulse" />
              {activeSessions.filter(s => s.status === 'live').length} live now
            </span>
          )}
        </div>
        {activeSessions.length === 0 ? (
          <div className="bg-fern/5 border border-dashed border-clay/30 rounded-xl p-6 text-center text-clay text-sm">
            No active sessions — go live below to start a demo
          </div>
        ) : (
          <div className="space-y-2">
            {activeSessions.map((session) => (
              <div key={session.id} className="flex items-center justify-between bg-cream border border-clay/20 rounded-xl px-4 py-3">
                <div className="flex items-center gap-3">
                  <span className={`w-2 h-2 rounded-full flex-shrink-0 ${session.status === 'live' ? 'bg-sage animate-pulse' : 'bg-clay/40'}`} />
                  <div>
                    <p className="font-semibold text-charcoal text-sm">{session.truck?.name}</p>
                    <p className="text-xs text-clay">
                      {session.venue?.name} · until {new Date(session.ends_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                </div>
                <button onClick={() => handleEndSession(session.id)} disabled={endingId === session.id}
                  className="text-xs font-semibold text-rust hover:text-rust/80 disabled:opacity-50 ml-4 flex-shrink-0">
                  {endingId === session.id ? 'Ending…' : 'End shift'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <h2 className="text-lg font-semibold text-charcoal mb-3">Go live on behalf of a truck</h2>
        {error && <div className="mb-4 p-3 bg-rust/10 text-rust rounded-lg text-sm">{error}</div>}

        {step === 'idle' && (
          <button onClick={() => setStep('truck')} className="w-full py-3 bg-sage text-cream rounded-xl font-semibold hover:bg-sage/90 text-sm">
            + Go live now
          </button>
        )}

        {step === 'truck' && (
          <div className="bg-cream border border-clay/20 rounded-xl p-4">
            <p className="text-sm font-semibold text-charcoal mb-3">Which truck?</p>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {trucks.map((truck) => (
                <button key={truck.id} onClick={() => { setSelectedTruck(truck); setStep('venue') }}
                  className="w-full text-left px-3 py-2.5 rounded-lg border border-clay/20 hover:border-amber bg-cream flex items-center justify-between">
                  <span className="font-medium text-charcoal text-sm">{truck.name}</span>
                  {truck.cuisine_type && <span className="text-xs text-clay">{truck.cuisine_type}</span>}
                </button>
              ))}
            </div>
            <button onClick={reset} className="mt-3 text-sm text-clay hover:text-charcoal">Cancel</button>
          </div>
        )}

        {step === 'venue' && selectedTruck && (
          <div className="bg-cream border border-clay/20 rounded-xl p-4">
            <p className="text-sm font-semibold text-charcoal mb-3">
              Where is <span className="text-amber">{selectedTruck.name}</span>?
            </p>
            <input type="text" value={venueSearch} onChange={(e) => setVenueSearch(e.target.value)}
              placeholder="Search venues…" autoFocus
              className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber mb-3 text-sm" />
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {(venueSearch.length >= 2 ? venueResults : venues).map((venue) => (
                <button key={venue.id} onClick={() => { setSelectedVenue(venue); setStep('time') }}
                  className="w-full text-left px-3 py-2.5 rounded-lg border border-clay/20 hover:border-amber bg-cream">
                  <p className="font-medium text-charcoal text-sm">{venue.name}</p>
                  {venue.address && <p className="text-xs text-clay">{venue.address}</p>}
                </button>
              ))}
            </div>
            <button onClick={() => setStep('truck')} className="mt-3 text-sm text-clay hover:text-charcoal">← Back</button>
          </div>
        )}

        {step === 'time' && selectedTruck && selectedVenue && (
          <div className="bg-cream border border-clay/20 rounded-xl p-4">
            <p className="text-sm font-semibold text-charcoal mb-0.5">
              <span className="text-amber">{selectedTruck.name}</span> at {selectedVenue.name}
            </p>
            <p className="text-xs text-clay mb-4">How long?</p>
            <div className="grid grid-cols-4 gap-2 mb-4">
              {[1, 2, 3, 4].map((h) => (
                <button key={h} onClick={() => setHours(h)}
                  className={`py-2 rounded-lg text-sm font-semibold border transition-colors ${hours === h ? 'bg-amber text-cream border-amber' : 'bg-cream border-clay/30 text-clay hover:border-amber'}`}>
                  {h}h
                </button>
              ))}
            </div>
            <button onClick={handleGoLive} className="w-full py-3 bg-sage text-cream rounded-xl font-semibold hover:bg-sage/90 text-sm">
              Go live now
            </button>
            <button onClick={() => setStep('venue')} className="mt-3 text-sm text-clay hover:text-charcoal block">← Back</button>
          </div>
        )}

        {step === 'going-live' && (
          <div className="bg-cream border border-clay/20 rounded-xl p-6 text-center text-clay text-sm">Going live…</div>
        )}
      </div>
    </div>
  )
}
