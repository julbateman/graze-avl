import { createAdminClient } from '@/lib/supabase/admin'
import { ClaimsClient } from './client'

export default async function ClaimsPage() {
  const supabase = createAdminClient()

  // Fetch pending claims with truck details
  const { data: claims, error } = await supabase
    .from('truck_claim_requests')
    .select(`
      *,
      truck:trucks(id, name, cuisine_type, photo_url)
    `)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Error fetching claims:', error)
    return (
      <div className="text-rust">
        Error loading claims. Please try again.
      </div>
    )
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold text-charcoal mb-6">
        Claim Requests
      </h1>

      {claims.length === 0 ? (
        <div className="bg-white rounded-xl p-8 border border-clay/20 text-center">
          <p className="text-clay">No pending claims</p>
        </div>
      ) : (
        <ClaimsClient claims={claims} />
      )}
    </div>
  )
}
