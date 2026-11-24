import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { DirectClaimClient } from './client'
import type { Truck } from '@/types/database'

type Props = {
  params: Promise<{ id: string }>
}

export default async function DirectClaimPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  // Fetch the truck
  const { data: truckData } = await supabase
    .from('trucks')
    .select('*')
    .eq('id', id)
    .single()

  const truck = truckData as Truck | null

  if (!truck) {
    notFound()
  }

  // If already claimed, show a different message
  if (truck.claimed) {
    return (
      <main className="flex min-h-full flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md text-center">
          <h1 className="text-2xl font-semibold text-charcoal mb-4">
            {truck.name}
          </h1>
          <p className="text-clay mb-6">
            This truck has already been claimed.
          </p>
          <Link
            href="/"
            className="inline-block px-6 py-2.5 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90 transition-colors"
          >
            Back to the map
          </Link>
        </div>
      </main>
    )
  }

  return <DirectClaimClient truck={truck as Truck} />
}
