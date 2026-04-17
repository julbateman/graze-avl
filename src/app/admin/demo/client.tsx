'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Truck, Venue } from '@/types/database'

type ActiveSession = {
  id: string
  truck: Truck
  venue: Venue
  ends_at: string
  starts_at: string
  status: string
  note: string | null
  schedule_id: string | null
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
    // Ensure today's scheduled sessions exist before loading
    await fetch('/api/admin/ensure-sessions', { method: 'POST' })

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const c = supabase as any
    const now = new Date()
    const todayStart = new Date(now); todayStart.setHours(0, 0, 0, 0)
    const todayEnd = new Date(now); todayEnd.setHours(23, 59, 59, 999)

    const [{ data: t }, { data: s }, { data: v }] = await Promise.all([
      c.from('trucks').select('*').eq('is_active', true).order('name'),
      c.from('truck_sessions')
        .select('*, truck:trucks(*), venue:venues(*)')
        .in('status', ['live', 'scheduled'])
        .gte('starts_at', todayStart.toISOString())
        .lte('starts_at', todayEnd.toISOString())
        .gt('ends_at', now.toISOString())
        .order('starts_at', { ascending: true }),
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

  const liveSessions = activeSessions.filter(s => s.status === 'live')
  const scheduledSessions = activeSessions.filter(s => s.status === 'scheduled')

  if (loading) return <div className="text-clay text-sm">Loading...</div>

  return (
    <div className="space-y-8">

      {/* Active sessions */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-semibold text-charcoal">Today's sessions</h2>
          <div className="flex items-center gap-3">
            {liveSessions.length > 0 && (
              <span className="flex items-center gap-1.5 text-xs font-semibold text-sage">
                <span className="w-1.5 h-1.5 bg-sage rounded-full animate-pulse" />
                {liveSessions.length} live now
              </span>
            )}
            <button onClick={loadData} className="text-xs text-clay hover:text-charcoal font-medium">
              ↻ Refresh
            </button>
          </div>
        </div>

        {activeSessions.length === 0 ? (
          <div className="bg-fern/5 border border-dashed border-clay/30 rounded-xl p-6 text-center text-clay text-sm">
            No active sessions today
          </div>
        ) : (
          <div className="space-y-2">
            {/* Live sessions first */}
            {liveSessions.length > 0 && (
              <div className="space-y-2">
                {liveSessions.map((session) => (
                  <SessionRow key={session.id} session={session} onEnd={handleEndSession} endingId={endingId} />
                ))}
              </div>
            )}

            {/* Scheduled sessions */}
            {scheduledSessions.length > 0 && (
              <>
                {liveSessions.length > 0 && (
                  <p className="text-xs font-medium text-clay pt-2 pb-1">Scheduled today</p>
                )}
                <div className="space-y-2">
                  {scheduledSessions.map((session) => (
                    <SessionRow key={session.id} session={session} onEnd={handleEndSession} endingId={endingId} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Go live flow */}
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
            <button onClick={() => setStep('truck')} className="mt-3 text-sm text-clay hover:text-charcoal">&lt; Back</button>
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
            <button onClick={() => setStep('venue')} className="mt-3 text-sm text-clay hover:text-charcoal block">&lt; Back</button>
          </div>
        )}

        {step === 'going-live' && (
          <div className="bg-cream border border-clay/20 rounded-xl p-6 text-center text-clay text-sm">Going live…</div>
        )}
      </div>
    </div>
  )
}

function SessionRow({ session, onEnd, endingId }: {
  session: ActiveSession
  onEnd: (id: string) => void
  endingId: string | null
}) {
  const isLive = session.status === 'live'
  const startTime = new Date(session.starts_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const endTime = new Date(session.ends_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  const isDemo = session.note === 'Demo session'
  const isScheduled = !!session.schedule_id

  return (
    <div className={`flex items-center justify-between rounded-xl px-4 py-3 border ${isLive ? 'bg-sage/5 border-sage/20' : 'bg-cream border-clay/20'}`}>
      <div className="flex items-center gap-3">
        <span className={`w-2 h-2 rounded-full flex-shrink-0 ${isLive ? 'bg-sage animate-pulse' : 'bg-clay/30'}`} />
        <div>
          <div className="flex items-center gap-2">
            <p className="font-semibold text-charcoal text-sm">{session.truck?.name}</p>
            {isDemo && <span className="text-[10px] font-semibold text-amber bg-amber/10 px-1.5 py-0.5 rounded">demo</span>}
            {isScheduled && !isDemo && <span className="text-[10px] font-semibold text-sage bg-sage/10 px-1.5 py-0.5 rounded">scheduled</span>}
          </div>
          <p className="text-xs text-clay">
            {session.venue?.name} · {isLive ? `until ${endTime}` : `${startTime} – ${endTime}`}
          </p>
        </div>
      </div>
      <button
        onClick={() => onEnd(session.id)}
        disabled={endingId === session.id}
        className="text-xs font-semibold text-rust hover:text-rust/80 disabled:opacity-50 ml-4 flex-shrink-0"
      >
        {endingId === session.id ? 'Ending…' : 'End'}
      </button>
    </div>
  )
}

export function DemoAccountSwitcher() {
  const supabase = createClient()
  const [switching, setSwitching] = useState<'customer' | 'owner' | null>(null)
  const [error, setError] = useState<string | null>(null)

  const demoAccounts = {
    customer: {
      email: process.env.NEXT_PUBLIC_DEMO_CUSTOMER_EMAIL,
      password: process.env.NEXT_PUBLIC_DEMO_CUSTOMER_PASSWORD,
    },
    owner: {
      email: process.env.NEXT_PUBLIC_DEMO_OWNER_EMAIL,
      password: process.env.NEXT_PUBLIC_DEMO_OWNER_PASSWORD,
    },
  }

  const switchTo = async (type: 'customer' | 'owner') => {
    const account = demoAccounts[type]
    if (!account.email || !account.password) {
      setError(`Demo ${type} account not configured. Add NEXT_PUBLIC_DEMO_${type.toUpperCase()}_EMAIL and NEXT_PUBLIC_DEMO_${type.toUpperCase()}_PASSWORD to .env.local`)
      return
    }

    setSwitching(type)
    setError(null)

    // Sign out current user
    await supabase.auth.signOut()

    // Sign in as demo account
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: account.email,
      password: account.password,
    })

    if (signInError) {
      setError(signInError.message)
      setSwitching(null)
      return
    }

    // Redirect to appropriate page
    window.location.href = type === 'owner' ? '/owner/dashboard' : '/'
  }

  const hasAccounts = demoAccounts.customer.email || demoAccounts.owner.email

  if (!hasAccounts) {
    return (
      <div className="mb-8 p-4 bg-amber/10 border border-amber/30 rounded-xl">
        <p className="text-sm text-charcoal font-medium">Demo accounts not configured</p>
        <p className="text-xs text-clay mt-1">
          Add NEXT_PUBLIC_DEMO_CUSTOMER_EMAIL, NEXT_PUBLIC_DEMO_CUSTOMER_PASSWORD, NEXT_PUBLIC_DEMO_OWNER_EMAIL, and NEXT_PUBLIC_DEMO_OWNER_PASSWORD to .env.local
        </p>
      </div>
    )
  }

  return (
    <div className="mb-8 p-4 bg-white border border-clay/20 rounded-xl">
      <p className="text-sm font-semibold text-charcoal mb-3">Switch Demo Account</p>
      {error && (
        <p className="text-xs text-rust mb-3">{error}</p>
      )}
      <div className="flex gap-3">
        <button
          onClick={() => switchTo('customer')}
          disabled={switching !== null}
          className="flex-1 py-2.5 px-4 bg-amber text-cream rounded-lg font-semibold text-sm hover:bg-amber/90 disabled:opacity-50"
        >
          {switching === 'customer' ? 'Switching…' : 'View as Customer'}
        </button>
        <button
          onClick={() => switchTo('owner')}
          disabled={switching !== null}
          className="flex-1 py-2.5 px-4 bg-sage text-cream rounded-lg font-semibold text-sm hover:bg-sage/90 disabled:opacity-50"
        >
          {switching === 'owner' ? 'Switching…' : 'View as Truck Owner'}
        </button>
      </div>
    </div>
  )
}
