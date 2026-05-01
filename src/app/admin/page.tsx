import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'

export default async function AdminDashboard() {
  const supabase = createAdminClient()

  // Get pending claims count
  const { count: pendingClaimsCount } = await supabase
    .from('truck_claim_requests')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'pending')

  // Get pending suggestions count
  const { count: pendingSuggestionsCount } = await supabase
    .from('truck_suggestions')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'pending')

  // Get total trucks and unclaimed trucks counts
  const { count: totalTrucksCount } = await supabase
    .from('trucks')
    .select('*', { count: 'exact', head: true })

  const { count: unclaimedTrucksCount } = await supabase
    .from('trucks')
    .select('*', { count: 'exact', head: true })
    .eq('claimed', false)

  return (
    <div>
      <h1 className="text-2xl font-semibold text-charcoal mb-6">
        Admin Dashboard
      </h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
        {/* Pending Claims */}
        <Link
          href="/admin/claims"
          className="bg-white rounded-xl p-4 border border-clay/20 hover:border-amber transition-colors"
        >
          <p className="text-sm text-clay">Pending Claims</p>
          <p className="text-3xl font-semibold text-charcoal mt-1">
            {pendingClaimsCount ?? 0}
          </p>
          {(pendingClaimsCount ?? 0) > 0 && (
            <span className="inline-block text-xs text-amber bg-amber/10 px-2 py-1 rounded mt-2 font-medium">Needs attention</span>
          )}
        </Link>

        {/* Pending Suggestions */}
        <Link
          href="/admin/suggestions"
          className="bg-white rounded-xl p-4 border border-clay/20 hover:border-amber transition-colors"
        >
          <p className="text-sm text-clay">Suggestions</p>
          <p className="text-3xl font-semibold text-charcoal mt-1">
            {pendingSuggestionsCount ?? 0}
          </p>
          {(pendingSuggestionsCount ?? 0) > 0 && (
            <span className="inline-block text-xs text-amber bg-amber/10 px-2 py-1 rounded mt-2 font-medium">Needs attention</span>
          )}
        </Link>

        {/* Total Trucks */}
        <div className="bg-white rounded-xl p-4 border border-clay/20">
          <p className="text-sm text-clay">Total Trucks</p>
          <p className="text-3xl font-semibold text-charcoal mt-1">
            {totalTrucksCount ?? 0}
          </p>
        </div>

        {/* Unclaimed Trucks */}
        <Link
          href="/admin/seed"
          className="bg-white rounded-xl p-4 border border-clay/20 hover:border-amber transition-colors"
        >
          <p className="text-sm text-clay">Unclaimed (Seeded)</p>
          <p className="text-3xl font-semibold text-charcoal mt-1">
            {unclaimedTrucksCount ?? 0}
          </p>
          <span className="inline-block text-xs text-sage bg-sage/10 px-2 py-1 rounded mt-2 font-medium">Add more</span>
        </Link>
      </div>

      <div className="bg-white rounded-xl p-6 border border-clay/20">
        <h2 className="text-lg font-semibold text-charcoal mb-4">
          Quick Actions
        </h2>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/admin/demo"
            className="px-4 py-2 bg-sage text-cream rounded-lg font-semibold hover:bg-sage/90"
          >
            Demo Mode
          </Link>
          <Link
            href="/admin/claims"
            className="px-4 py-2 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90"
          >
            Review Claims
          </Link>
          <Link
            href="/admin/suggestions"
            className="px-4 py-2 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90"
          >
            Review Suggestions
          </Link>
          <Link
            href="/admin/seed"
            className="px-4 py-2 bg-sage text-cream rounded-lg font-semibold hover:bg-sage/90"
          >
            Seed New Truck
          </Link>
        </div>
      </div>
    </div>
  )
}
