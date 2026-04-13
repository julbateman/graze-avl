import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { OwnerDashboardClient } from './client'
import type { Profile, Truck, TruckSession, TruckSchedule, Venue } from '@/types/database'

type SessionWithVenue = TruckSession & { venue: Venue | null }
type ScheduleWithVenue = TruckSchedule & { venue: Venue | null }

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

  // Get active/live session if truck exists
  let activeSession: SessionWithVenue | null = null
  let scheduledSessions: SessionWithVenue[] = []
  let schedules: ScheduleWithVenue[] = []

  if (truck) {
    // Get live session (currently active)
    const { data: liveSessionData } = await supabase
      .from('truck_sessions')
      .select('*, venue:venues(*)')
      .eq('truck_id', truck.id)
      .eq('status', 'live')
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    if (liveSessionData) {
      activeSession = liveSessionData as SessionWithVenue
    }

    // Get upcoming scheduled sessions
    const { data: scheduledData } = await supabase
      .from('truck_sessions')
      .select('*, venue:venues(*)')
      .eq('truck_id', truck.id)
      .eq('status', 'scheduled')
      .gte('starts_at', new Date().toISOString())
      .order('starts_at', { ascending: true })
      .limit(10)

    if (scheduledData) {
      scheduledSessions = scheduledData as SessionWithVenue[]
    }

    // Get recurring schedules
    const { data: scheduleData } = await supabase
      .from('truck_schedules')
      .select('*, venue:venues(*)')
      .eq('truck_id', truck.id)
      .eq('is_active', true)
      .order('day_of_week', { ascending: true })

    if (scheduleData) {
      schedules = scheduleData as ScheduleWithVenue[]
    }
  }

  return (
    <OwnerDashboardClient
      profile={profile}
      initialTruck={truck}
      initialSession={activeSession}
      initialScheduledSessions={scheduledSessions}
      initialSchedules={schedules}
    />
  )
}
