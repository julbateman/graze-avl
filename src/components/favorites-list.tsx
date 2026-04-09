'use client'

import { useState } from 'react'
import Link from 'next/link'
import { FavoriteTruckCard } from './favorite-truck-card'

type Truck = {
  id: string
  name: string
  cuisine_type: string | null
  recommend_count: number
}

type FavoritesListProps = {
  initialTrucks: Truck[]
}

export function FavoritesList({ initialTrucks }: FavoritesListProps) {
  const [trucks, setTrucks] = useState(initialTrucks)

  const handleUnfollow = (truckId: string) => {
    setTrucks((prev) => prev.filter((t) => t.id !== truckId))
  }

  if (trucks.length === 0) {
    return (
      <div className="mt-6 rounded-xl border-2 border-dashed border-clay/30 p-8 text-center">
        <h2 className="text-lg font-semibold text-charcoal">
          No favorites yet
        </h2>
        <p className="mt-2 text-clay">
          Find trucks on the map and tap the heart icon to follow them.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-lg bg-amber px-4 py-2 font-semibold text-cream hover:bg-amber/90"
        >
          Browse the map
        </Link>
      </div>
    )
  }

  return (
    <div className="mt-4 space-y-3">
      {trucks.map((truck) => (
        <FavoriteTruckCard
          key={truck.id}
          truck={truck}
          onUnfollow={handleUnfollow}
        />
      ))}
    </div>
  )
}
