import { createAdminClient } from '@/lib/supabase/admin'
import { SchedulesClient } from './client'
import type { Truck, Venue, TruckSchedule } from '@/types/database'

type ScheduleWithDetails = TruckSchedule & {
  venue: Venue | null
}

type TruckWithSchedules = Truck & {
  schedules: ScheduleWithDetails[]
}

export default async function AdminSchedulesPage() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any

  const [{ data: trucks }, { data: venues }, { data: schedules }] = await Promise.all([
    admin.from('trucks').select('*').eq('is_active', true).order('name'),
    admin.from('venues').select('*').order('appearance_count', { ascending: false }),
    admin.from('truck_schedules').select('*, venue:venues(*)').eq('is_active', true),
  ])

  // Attach schedules to trucks
  const trucksWithSchedules: TruckWithSchedules[] = ((trucks ?? []) as Truck[]).map((truck: Truck) => ({
    ...truck,
    schedules: ((schedules ?? []) as ScheduleWithDetails[]).filter(
      (s: ScheduleWithDetails) => s.truck_id === truck.id
    ),
  }))

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold text-charcoal">Schedules</h1>
        <p className="text-sm text-clay mt-1">
          Set recurring weekly schedules for trucks. Sessions are auto-created each day.
        </p>
      </div>
      <SchedulesClient
        trucks={trucksWithSchedules}
        venues={(venues ?? []) as Venue[]}
      />
    </div>
  )
}
