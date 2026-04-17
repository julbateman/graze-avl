import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'
import type { Truck } from '@/types/database'
import { TruckIcon } from '@/components/icons/truck-icon'

export default async function AdminTrucksPage() {
  const supabase = createAdminClient()

  // Get all trucks, ordered by claimed status then name
  const { data: trucks } = await supabase
    .from('trucks')
    .select('*')
    .order('claimed', { ascending: true })
    .order('name', { ascending: true })

  const truckList = (trucks || []) as Truck[]
  const unclaimed = truckList.filter(t => !t.claimed)
  const claimed = truckList.filter(t => t.claimed)

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-charcoal">Manage Trucks</h1>
        <Link
          href="/admin/seed"
          className="px-4 py-2 bg-sage text-cream rounded-lg font-semibold hover:bg-sage/90 text-sm"
        >
          + Seed New Truck
        </Link>
      </div>

      {/* Unclaimed trucks */}
      <div className="mb-8">
        <h2 className="text-lg font-semibold text-charcoal mb-3">
          Unclaimed Trucks ({unclaimed.length})
        </h2>
        {unclaimed.length === 0 ? (
          <p className="text-sm text-clay">No unclaimed trucks</p>
        ) : (
          <div className="space-y-2">
            {unclaimed.map((truck) => (
              <TruckRow key={truck.id} truck={truck} />
            ))}
          </div>
        )}
      </div>

      {/* Claimed trucks */}
      <div>
        <h2 className="text-lg font-semibold text-charcoal mb-3">
          Claimed Trucks ({claimed.length})
        </h2>
        {claimed.length === 0 ? (
          <p className="text-sm text-clay">No claimed trucks</p>
        ) : (
          <div className="space-y-2">
            {claimed.map((truck) => (
              <TruckRow key={truck.id} truck={truck} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

function TruckRow({ truck }: { truck: Truck }) {
  const hasPhoto = !!truck.photo_url
  const hasWebsite = !!truck.website_url
  const hasMenu = !!(truck.menu_url || truck.menu_image_url)

  return (
    <div className="flex items-center gap-4 bg-white rounded-xl border border-clay/20 p-4">
      {/* Photo */}
      <div className="w-12 h-12 rounded-lg bg-fern/20 flex-shrink-0 overflow-hidden">
        {truck.photo_url ? (
          <img
            src={truck.photo_url}
            alt={truck.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-clay">
            <TruckIcon size="md" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <p className="font-semibold text-charcoal truncate">{truck.name}</p>
        <p className="text-sm text-clay truncate">
          {truck.cuisine_type || 'No cuisine type'}
        </p>
        <div className="flex gap-2 mt-1">
          <span className={`text-xs ${hasPhoto ? 'text-sage' : 'text-clay/50'}`}>
            {hasPhoto ? '✓' : '○'} Photo
          </span>
          <span className={`text-xs ${hasWebsite ? 'text-sage' : 'text-clay/50'}`}>
            {hasWebsite ? '✓' : '○'} Website
          </span>
          <span className={`text-xs ${hasMenu ? 'text-sage' : 'text-clay/50'}`}>
            {hasMenu ? '✓' : '○'} Menu
          </span>
        </div>
      </div>

      {/* Status badge */}
      <div className="flex-shrink-0">
        {truck.claimed ? (
          <span className="text-xs font-medium text-sage bg-sage/10 px-2 py-1 rounded">
            Claimed
          </span>
        ) : (
          <span className="text-xs font-medium text-amber bg-amber/10 px-2 py-1 rounded">
            Unclaimed
          </span>
        )}
      </div>

      {/* Edit button */}
      <Link
        href={`/admin/trucks/${truck.id}`}
        className="px-3 py-1.5 text-sm font-medium text-amber bg-amber/10 hover:bg-amber/20 rounded-lg"
      >
        Edit
      </Link>
    </div>
  )
}
