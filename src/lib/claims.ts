import { createAdminClient } from '@/lib/supabase/admin'

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export type ClaimResult =
  | { ok: true; truck: { id: string; name: string } }
  | { ok: false; status: number; error: string }

type ClaimRow = {
  id: string
  truck_id: string
  claimant_email: string
  claimant_name: string | null
  status: string
}

/**
 * Transfers ownership of a seeded truck to a user, but only when the request
 * corresponds to a real claim that an admin has already approved.
 *
 * Every one of these checks matters — without them any authenticated user can
 * post an arbitrary truck id and take ownership of a seeded truck, since truck
 * ids are public (see /api/trucks/search).
 *
 *   1. claimId and truckId are well-formed uuids
 *   2. the claim exists
 *   3. an admin approved it
 *   4. it refers to the truck being claimed
 *   5. the approved claimant's email matches the signed-in user
 *
 * The final update is guarded on `claimed = false`, which makes an approved
 * claim effectively single-use: a second attempt matches no row.
 */
export async function completeTruckClaim({
  userId,
  userEmail,
  claimId,
  truckId,
  displayName,
}: {
  userId: string
  userEmail: string | undefined
  claimId: unknown
  truckId: unknown
  displayName?: string | null
}): Promise<ClaimResult> {
  if (typeof claimId !== 'string' || !UUID_RE.test(claimId)) {
    return { ok: false, status: 400, error: 'Invalid or missing claim ID' }
  }
  if (typeof truckId !== 'string' || !UUID_RE.test(truckId)) {
    return { ok: false, status: 400, error: 'Invalid or missing truck ID' }
  }
  if (!userEmail) {
    return { ok: false, status: 403, error: 'Account has no verified email address' }
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const admin = createAdminClient() as any

  const { data: claim } = (await admin
    .from('truck_claim_requests')
    .select('id, truck_id, claimant_email, claimant_name, status')
    .eq('id', claimId)
    .maybeSingle()) as { data: ClaimRow | null }

  // Deliberately vague: don't let a caller probe which claim ids exist.
  const denied: ClaimResult = {
    ok: false,
    status: 403,
    error: 'This claim could not be verified for your account.',
  }

  if (!claim) return denied
  if (claim.status !== 'approved') return denied
  if (claim.truck_id !== truckId) return denied
  if (claim.claimant_email.trim().toLowerCase() !== userEmail.trim().toLowerCase()) {
    return denied
  }

  // Promote the profile to truck_owner. The signup trigger normally creates the
  // row; create it here too in case that trigger didn't fire.
  const { data: profile } = (await admin
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle()) as { data: { role: string } | null }

  if (!profile) {
    const { error } = await admin.from('profiles').insert({
      id: userId,
      role: 'truck_owner',
      display_name: displayName ?? claim.claimant_name ?? null,
    })
    if (error) {
      console.error('completeTruckClaim: failed to create profile', error)
      return { ok: false, status: 500, error: 'Could not set up your account' }
    }
  } else if (profile.role !== 'truck_owner') {
    const { error } = await admin
      .from('profiles')
      .update({ role: 'truck_owner' })
      .eq('id', userId)
    if (error) {
      console.error('completeTruckClaim: failed to update role', error)
      return { ok: false, status: 500, error: 'Could not set up your account' }
    }
  }

  const { data: truck, error: truckError } = (await admin
    .from('trucks')
    .update({ owner_id: userId, claimed: true })
    .eq('id', truckId)
    .eq('claimed', false)
    .select('id, name')
    .maybeSingle()) as {
    data: { id: string; name: string } | null
    error: Error | null
  }

  if (truckError) {
    console.error('completeTruckClaim: failed to claim truck', truckError)
    return { ok: false, status: 500, error: 'Could not complete the claim' }
  }

  if (!truck) {
    return { ok: false, status: 409, error: 'This truck has already been claimed.' }
  }

  return { ok: true, truck }
}
