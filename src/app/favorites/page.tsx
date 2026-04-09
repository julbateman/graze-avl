import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'
import { SignOutButton } from '@/components/signout-button'
import { FavoritesList } from '@/components/favorites-list'

export default async function FavoritesPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Get user's followed trucks with truck details
  const { data: follows } = await supabase
    .from('follows')
    .select('*, truck:trucks(*)')
    .eq('customer_id', user.id)
    .order('created_at', { ascending: false })

  type TruckData = {
    id: string
    name: string
    cuisine_type: string | null
    recommend_count: number
  }

  type FollowWithTruck = {
    id: string
    customer_id: string
    truck_id: string
    created_at: string
    truck: TruckData | null
  }

  const trucks: TruckData[] =
    (follows as FollowWithTruck[] | null)
      ?.map((f) => f.truck)
      .filter((t): t is TruckData => t !== null) || []

  return (
    <main className="flex min-h-full flex-col">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-clay/20 px-4 py-3">
        <Link href="/">
          <Wordmark size="sm" showTagline={false} />
        </Link>
        <nav className="flex items-center gap-3">
          <Link
            href="/"
            className="text-sm font-semibold text-clay hover:text-charcoal"
          >
            Map
          </Link>
          <SignOutButton className="text-sm font-semibold text-clay hover:text-charcoal" />
        </nav>
      </header>

      <div className="flex-1 p-4">
        <h1 className="text-xl font-semibold text-charcoal">Your favorites</h1>
        <p className="mt-1 text-sm text-clay">
          Trucks you follow will appear here and on your morning digest.
        </p>

        <FavoritesList initialTrucks={trucks} />
      </div>
    </main>
  )
}
