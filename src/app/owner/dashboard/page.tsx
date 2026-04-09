import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { OwnerDashboardClient } from './client'
import type { Profile, Truck, TruckSession, Venue } from '@/types/database'

type SessionWithVenue = TruckSession & { venue: Venue | null }

export default async function OwnerDashboardPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Get profile and verify owner role
  const { data: profileData } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  const profile = profileData as Profile | null

  if (!profile || profile.role !== 'truck_owner') {
    redirect('/')
  }

  // Get owner's truck (one truck per owner for MVP)
  const { data: truckData } = await supabase
    .from('trucks')
    .select('*')
    .eq('owner_id', user.id)
    .eq('is_active', true)
    .single()

  const truck = truckData as Truck | null

  // Get active session if truck exists
  let activeSession: SessionWithVenue | null = null
  if (truck) {
    const { data: sessionData } = await supabase
      .from('truck_sessions')
      .select('*, venue:venues(*)')
      .eq('truck_id', truck.id)
      .in('status', ['live', 'scheduled'])
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (sessionData) {
      activeSession = sessionData as SessionWithVenue
    }
  }

  return (
    <OwnerDashboardClient
      profile={profile}
      initialTruck={truck}
      initialSession={activeSession}
    />
  )
}
