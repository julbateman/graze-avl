'use client'

import { useState, useEffect } from 'react'
import { VenueForm } from '@/components/admin/venue-form'
import { createClient } from '@/lib/supabase/client'
import type { Venue } from '@/types/database'

export default function AdminVenuesPage() {
  const [venues, setVenues] = useState<Venue[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [editingVenue, setEditingVenue] = useState<Venue | null>(null)
  const supabase = createClient()

  useEffect(() => {
    const fetchVenues = async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any)
        .from('venues')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50)

      setVenues(data || [])
      setLoading(false)
    }

    fetchVenues()
  }, [supabase])

  const handleVenueCreated = (venue: Venue) => {
    if (editingVenue) {
      // Update existing venue in list
      setVenues(venues.map(v => v.id === venue.id ? venue : v))
      setEditingVenue(null)
    } else {
      // Add new venue to list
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

      {/* Existing venues list */}
      <div className="bg-white rounded-xl border border-clay/20">
        <div className="px-4 py-3 border-b border-clay/20">
          <h2 className="font-semibold text-charcoal">
            Recent Venues ({venues.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-8 text-center text-clay">Loading...</div>
        ) : venues.length === 0 ? (
          <div className="p-8 text-center text-clay">No venues yet</div>
        ) : (
          <div className="divide-y divide-clay/10">
            {venues.map((venue) => (
              <div key={venue.id} className="px-4 py-3 flex items-center gap-4">
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-charcoal truncate">
                    {venue.name}
                  </p>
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
                <div className="flex items-center gap-3">
                  <div className="text-right text-sm">
                    {venue.lat && venue.lng ? (
                      <span className="text-sage font-medium">
                        Location set
                      </span>
                    ) : (
                      <span className="text-rust">
                        No location
                      </span>
                    )}
                  </div>
                  <button
                    onClick={() => handleEdit(venue)}
                    className="px-3 py-1 text-sm border border-clay/30 rounded text-clay hover:border-amber hover:text-amber"
                  >
                    Edit
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
