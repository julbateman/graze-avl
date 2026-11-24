'use client'

import { useState, useEffect } from 'react'
import { VenueForm } from '@/components/admin/venue-form'
import { createClient } from '@/lib/supabase/client'
import type { Venue } from '@/types/database'

type Filter = 'all' | 'unverified' | 'hidden'

export default function AdminVenuesPage() {
  const [venues, setVenues] = useState<Venue[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null)
  const [filter, setFilter] = useState<Filter>('all')
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const fetchVenues = async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any)
        .from('venues')
        .select('*')
        .order('created_at', { ascending: false })

      setVenues(data || [])
      setLoading(false)
    }

    fetchVenues()
  }, [supabase])

  const filteredVenues = venues.filter((v) => {
    if (filter === 'unverified') return !v.verified && !v.hidden
    if (filter === 'hidden') return v.hidden
    return !v.hidden // 'all' shows non-hidden venues
  })

  const counts = {
    all: venues.filter(v => !v.hidden).length,
    unverified: venues.filter(v => !v.verified && !v.hidden).length,
    hidden: venues.filter(v => v.hidden).length,
  }

  const handleVenueCreated = (venue: Venue) => {
    if (editingVenue) {
      setVenues(venues.map(v => v.id === venue.id ? venue : v))
      setEditingVenue(null)
    } else {
      setVenues([venue, ...venues])
      setShowForm(false)
    }
  }

  const handleEdit = (venue: Venue) => {
    setEditingVenue(venue)
    setShowForm(false)
  }

  const handleCancelEdit = () => {
    setEditingVenue(null)
    setShowForm(false)
  }

  const handleToggle = async (venueId: string, field: 'verified' | 'hidden', value: boolean) => {
    setActionLoading(venueId)
    const response = await fetch('/api/admin/venues', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: venueId, [field]: value }),
    })

    if (response.ok) {
      setVenues(venues.map(v =>
        v.id === venueId ? { ...v, [field]: value } : v
      ))
    }
    setActionLoading(null)
  }

  const handleDelete = async (venueId: string) => {
    setActionLoading(venueId)
    const response = await fetch('/api/admin/venues', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: venueId }),
    })

    if (response.ok) {
      setVenues(venues.filter(v => v.id !== venueId))
    } else {
      const data = await response.json()
      alert(data.error || 'Failed to delete venue')
    }
    setDeleteConfirm(null)
    setActionLoading(null)
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-charcoal">Venues</h1>
          <p className="text-sm text-clay mt-1">
            Add and manage venue locations
          </p>
        </div>
        {!showForm && !editingVenue && (
          <button
            onClick={() => setShowForm(true)}
            className="px-4 py-2 bg-sage text-cream rounded-lg font-semibold hover:bg-sage/90"
          >
            + Add Venue
          </button>
        )}
      </div>

      {(showForm || editingVenue) && (
        <VenueForm
          venue={editingVenue || undefined}
          onCreated={handleVenueCreated}
          onCancel={handleCancelEdit}
        />
      )}

      {/* Filter tabs */}
      <div className="flex gap-2">
        {(['all', 'unverified', 'hidden'] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              filter === f
                ? 'bg-amber text-cream'
                : 'bg-clay/10 text-clay hover:bg-clay/20'
            }`}
          >
            {f === 'all' && `All (${counts.all})`}
            {f === 'unverified' && `Unverified (${counts.unverified})`}
            {f === 'hidden' && `Hidden (${counts.hidden})`}
          </button>
        ))}
      </div>

      {/* Existing venues list */}
      <div className="bg-white rounded-xl border border-clay/20">
        <div className="px-4 py-3 border-b border-clay/20">
          <h2 className="font-semibold text-charcoal">
            Venues ({filteredVenues.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-clay">Loading...</div>
        ) : filteredVenues.length === 0 ? (
          <div className="p-8 text-center text-clay">No venues found</div>
        ) : (
          <div className="divide-y divide-clay/10">
            {filteredVenues.map((venue) => (
              <div key={venue.id} className="px-4 py-3 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-charcoal truncate">
                      {venue.name}
                    </p>
                    {venue.verified && (
                      <span className="text-sage" title="Verified">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                        </svg>
                      </span>
                    )}
                    {venue.hidden && (
                      <span className="text-rust" title="Hidden">
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                        </svg>
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-clay">
                    <span className="capitalize">{venue.category || 'other'}</span>
                    {venue.address && (
                      <>
                        <span>·</span>
                        <span className="truncate">{venue.address}</span>
                      </>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <button
                    onClick={() => handleToggle(venue.id, 'verified', !venue.verified)}
                    disabled={actionLoading === venue.id}
                    className={`px-2 py-1 text-xs font-medium rounded transition-colors disabled:opacity-50 ${
                      venue.verified
                        ? 'bg-sage/10 text-sage hover:bg-sage/20'
                        : 'bg-clay/10 text-clay hover:bg-clay/20'
                    }`}
                  >
                    {venue.verified ? 'Verified' : 'Verify'}
                  </button>
                  <button
                    onClick={() => handleToggle(venue.id, 'hidden', !venue.hidden)}
                    disabled={actionLoading === venue.id}
                    className={`px-2 py-1 text-xs font-medium rounded transition-colors disabled:opacity-50 ${
                      venue.hidden
                        ? 'bg-rust/10 text-rust hover:bg-rust/20'
                        : 'bg-clay/10 text-clay hover:bg-clay/20'
                    }`}
                  >
                    {venue.hidden ? 'Unhide' : 'Hide'}
                  </button>
                  <button
                    onClick={() => setDeleteConfirm(venue.id)}
                    disabled={actionLoading === venue.id}
                    className="px-2 py-1 text-xs font-medium rounded bg-clay/10 text-rust hover:bg-rust/10 transition-colors disabled:opacity-50"
                  >
                    Delete
                  </button>
                  <button
                    onClick={() => handleEdit(venue)}
                    className="px-2 py-1 text-xs font-medium border border-clay/30 rounded text-clay hover:border-amber hover:text-amber"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-charcoal/50"
            onClick={() => setDeleteConfirm(null)}
          />
          <div className="relative bg-cream rounded-2xl w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold text-charcoal mb-2">Delete Venue?</h2>
            <p className="text-sm text-clay mb-4">
              This will permanently delete this venue. If there are active sessions, you&apos;ll need to end them first.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2 border border-clay/30 text-clay rounded-lg font-semibold hover:bg-clay/5"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={actionLoading === deleteConfirm}
                className="flex-1 py-2 bg-rust text-cream rounded-lg font-semibold hover:bg-rust/90 disabled:opacity-50"
              >
                {actionLoading === deleteConfirm ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
