import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { AdminTruckForm } from './client'
import type { Truck } from '@/types/database'

type Props = {
  params: Promise<{ id: string }>
}

export default async function AdminEditTruckPage({ params }: Props) {
  const { id } = await params
  const supabase = createAdminClient()

  const { data: truck } = await supabase
    .from('trucks')
    .select('*')
    .eq('id', id)
    .single()

  if (!truck) {
    notFound()
  }

  return (
    <div>
      <AdminTruckForm truck={truck as Truck} />
    </div>
  )
}
