'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'

type FavoriteTruckCardProps = {
  truck: {
    id: string
    name: string
    cuisine_type: string | null
    recommend_count: number
  }
  onUnfollow: (truckId: string) => void
}

export function FavoriteTruckCard({ truck, onUnfollow }: FavoriteTruckCardProps) {
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const { showToast } = useToast()

  const handleUnfollow = async () => {
    setLoading(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { error } = await supabase
        .from('follows')
        .delete()
        .eq('customer_id', user.id)
        .eq('truck_id', truck.id)

      if (error) throw error

      onUnfollow(truck.id)
    } catch (err) {
      console.error('Error unfollowing:', err)
      showToast('Failed to unfollow. Please try again.', 'error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="rounded-lg border border-clay/20 bg-cream p-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-semibold text-charcoal">{truck.name}</h2>
          {truck.cuisine_type && (
            <p className="text-sm text-clay">{truck.cuisine_type}</p>
          )}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-between text-sm">
        <span className="text-clay">
          {truck.recommend_count} recommendations
        </span>
        <button
          onClick={handleUnfollow}
          disabled={loading}
          className="font-semibold text-rust hover:text-rust/80 disabled:opacity-50"
        >
          {loading ? 'Unfollowing...' : 'Unfollow'}
        </button>
      </div>
    </div>
  )
}
