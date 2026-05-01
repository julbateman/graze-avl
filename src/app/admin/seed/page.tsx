import { Suspense } from 'react'
import { createAdminClient } from '@/lib/supabase/admin'
import { SeedClient } from './client'

export default async function SeedPage() {
  const supabase = createAdminClient()

  // Fetch existing venues for the picker
  const { data: venues } = await supabase
    .from('venues')
    .select('*')
    .order('name')

  // Fetch unclaimed trucks
  const { data: unclaimedTrucks } = await supabase
    .from('trucks')
    .select('*, venues:truck_sessions(venue:venues(name))')
    .eq('claimed', false)
    .order('created_at', { ascending: false })

  return (
    <div>
      <h1 className="text-2xl font-semibold text-charcoal mb-6">
        Seed Trucks
      </h1>

      <Suspense fallback={<div className="text-clay">Loading...</div>}>
        <SeedClient venues={venues || []} unclaimedTrucks={unclaimedTrucks || []} />
      </Suspense>
    </div>
  )
}
