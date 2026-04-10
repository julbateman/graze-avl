'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Truck } from '@/types/database'

type TruckFormProps = {
  truck?: Truck
  onSuccess: (truck: Truck) => void
  onCancel: () => void
}

export function TruckForm({ truck, onSuccess, onCancel }: TruckFormProps) {
  const supabase = createClient()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState(truck?.name || '')
  const [cuisineType, setCuisineType] = useState(truck?.cuisine_type || '')
  const [description, setDescription] = useState(truck?.description || '')
  const [instagramUrl, setInstagramUrl] = useState(truck?.instagram_url || '')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError('Not authenticated')
      setLoading(false)
      return
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any

    if (truck) {
      // Update existing truck
      const { data, error: updateError } = await client
        .from('trucks')
        .update({
          name,
          cuisine_type: cuisineType || null,
          description: description || null,
          instagram_url: instagramUrl || null,
        })
        .eq('id', truck.id)
        .select()
        .single()

      if (updateError) {
        setError(updateError.message)
        setLoading(false)
        return
      }

      onSuccess(data as Truck)
    } else {
      // Create new truck
      const { data, error: insertError } = await client
        .from('trucks')
        .insert({
          owner_id: user.id,
          name,
          cuisine_type: cuisineType || null,
          description: description || null,
          instagram_url: instagramUrl || null,
        })
        .select()
        .single()

      if (insertError) {
        setError(insertError.message)
        setLoading(false)
        return
      }

      onSuccess(data as Truck)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-clay/20 p-6">
      <h2 className="text-lg font-semibold text-charcoal mb-4">
        {truck ? 'Edit Your Truck' : 'Add Your Truck'}
      </h2>

      {error && (
        <div className="mb-4 p-3 bg-rust/10 text-rust rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Truck Name *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
            placeholder="e.g. Taco Mundo"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Cuisine Type
          </label>
          <input
            type="text"
            value={cuisineType}
            onChange={(e) => setCuisineType(e.target.value)}
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
            placeholder="e.g. Mexican, BBQ, Thai"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber resize-none"
            placeholder="Tell customers what makes your truck special..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Instagram URL
          </label>
          <input
            type="url"
            value={instagramUrl}
            onChange={(e) => setInstagramUrl(e.target.value)}
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
            placeholder="https://instagram.com/yourtruck"
          />
        </div>
      </div>

      <div className="flex gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2.5 border border-clay/30 rounded-lg font-semibold text-clay hover:bg-clay/5"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="flex-1 py-2.5 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90 disabled:opacity-50"
        >
          {loading ? 'Saving...' : truck ? 'Save Changes' : 'Create Truck'}
        </button>
      </div>
    </form>
  )
}
