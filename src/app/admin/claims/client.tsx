'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { Truck } from '@/types/database'
import { TruckIcon } from '@/components/icons/truck-icon'

type ClaimWithTruck = {
  id: string
  truck_id: string
  claimant_name: string
  claimant_email: string
  claimant_phone: string | null
  message: string | null
  status: string
  created_at: string
  truck: Pick<Truck, 'id' | 'name' | 'cuisine_type' | 'photo_url'> | null
}

type ClaimsClientProps = {
  claims: ClaimWithTruck[]
}

type ApproveResult = {
  success: boolean
  emailSent: boolean
  emailError?: string
  inviteLink?: string
  truckName?: string
  claimantEmail?: string
}

export function ClaimsClient({ claims: initialClaims }: ClaimsClientProps) {
  const router = useRouter()
  const [claims, setClaims] = useState(initialClaims)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [showDenyModal, setShowDenyModal] = useState<string | null>(null)
  const [denyNote, setDenyNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [approveResult, setApproveResult] = useState<ApproveResult | null>(null)

  const handleApprove = async (claimId: string) => {
    setProcessingId(claimId)
    setError(null)
    setApproveResult(null)

    const claim = claims.find(c => c.id === claimId)

    try {
      console.log('Approving claim:', claimId)
      const response = await fetch(`/api/admin/claims/${claimId}/approve`, {
        method: 'POST',
      })

      const data = await response.json()
      console.log('Approve response:', response.status, data)

      if (!response.ok) {
        const errorMsg = data.error || `Failed to approve claim (${response.status})`
        console.error('Approve error:', errorMsg)
        setError(errorMsg)
        setProcessingId(null)
        return
      }

      // Show result with email status
      setApproveResult({
        ...data,
        truckName: claim?.truck?.name,
        claimantEmail: claim?.claimant_email,
      })

      // Remove from list (don't refresh yet - wait for modal dismiss)
      setClaims(claims.filter(c => c.id !== claimId))
    } catch (err) {
      console.error('Approve fetch error:', err)
      setError('Failed to approve claim - network error')
    } finally {
      setProcessingId(null)
    }
  }

  const handleDeny = async (claimId: string) => {
    setProcessingId(claimId)
    setError(null)

    try {
      const response = await fetch(`/api/admin/claims/${claimId}/deny`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminNote: denyNote || undefined }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Failed to deny claim')
        setProcessingId(null)
        return
      }

      // Remove from list
      setClaims(claims.filter(c => c.id !== claimId))
      setShowDenyModal(null)
      setDenyNote('')
      router.refresh()
    } catch {
      setError('Failed to deny claim')
    } finally {
      setProcessingId(null)
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    })
  }

  return (
    <>
      {error && (
        <div className="mb-4 p-3 bg-rust/10 text-rust rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {claims.map((claim) => (
          <div
            key={claim.id}
            className="bg-white rounded-xl p-4 border border-clay/20"
          >
            <div className="flex items-start gap-4">
              {/* Truck photo */}
              <div className="w-16 h-16 rounded-lg bg-fern/20 flex-shrink-0 overflow-hidden">
                {claim.truck?.photo_url ? (
                  <img
                    src={claim.truck.photo_url}
                    alt={claim.truck.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-clay">
                    <TruckIcon size="lg" />
                  </div>
                )}
              </div>

              {/* Claim details */}
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-charcoal">
                  {claim.truck?.name || 'Unknown Truck'}
                </h3>
                {claim.truck?.cuisine_type && (
                  <p className="text-sm text-clay">{claim.truck.cuisine_type}</p>
                )}

                <div className="mt-2 text-sm">
                  <p>
                    <span className="text-clay">Claimant:</span>{' '}
                    <span className="text-charcoal font-medium">{claim.claimant_name}</span>
                  </p>
                  <p>
                    <span className="text-clay">Email:</span>{' '}
                    <a
                      href={`mailto:${claim.claimant_email}`}
                      className="text-amber hover:underline"
                    >
                      {claim.claimant_email}
                    </a>
                  </p>
                  {claim.claimant_phone && (
                    <p>
                      <span className="text-clay">Phone:</span>{' '}
                      <a
                        href={`tel:${claim.claimant_phone}`}
                        className="text-amber hover:underline"
                      >
                        {claim.claimant_phone}
                      </a>
                    </p>
                  )}
                </div>

                {claim.message && (
                  <div className="mt-2 p-2 bg-cream rounded text-sm text-charcoal">
                    &quot;{claim.message}&quot;
                  </div>
                )}

                <p className="mt-2 text-xs text-clay" suppressHydrationWarning>
                  Submitted {formatDate(claim.created_at)}
                </p>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-2">
                <button
                  onClick={() => handleApprove(claim.id)}
                  disabled={processingId === claim.id}
                  className="px-4 py-2 bg-sage text-cream rounded-lg font-semibold text-sm hover:bg-sage/90 disabled:opacity-50"
                >
                  {processingId === claim.id ? 'Processing...' : 'Approve'}
                </button>
                <button
                  onClick={() => setShowDenyModal(claim.id)}
                  disabled={processingId === claim.id}
                  className="px-4 py-2 border border-rust text-rust rounded-lg font-semibold text-sm hover:bg-rust/5 disabled:opacity-50"
                >
                  Deny
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Approve result modal */}
      {approveResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-charcoal/50"
            onClick={() => {
              setApproveResult(null)
              router.refresh()
            }}
          />

          <div className="relative bg-cream rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-charcoal mb-2">
              Claim Approved
            </h2>
            <p className="text-sm text-clay mb-4">
              {approveResult.truckName} has been approved for {approveResult.claimantEmail}
            </p>

            {approveResult.emailSent ? (
              <div className="p-3 bg-sage/10 text-sage rounded-lg text-sm mb-4">
                Email sent successfully! The claimant will receive a magic link to complete their account setup.
              </div>
            ) : (
              <div className="space-y-3 mb-4">
                <div className="p-3 bg-rust/10 text-rust rounded-lg text-sm">
                  Email failed to send{approveResult.emailError ? `: ${approveResult.emailError}` : ''}
                </div>
                {approveResult.inviteLink && (
                  <div>
                    <p className="text-sm text-charcoal font-medium mb-1">
                      Copy this link to send manually:
                    </p>
                    <div className="p-2 bg-white border border-clay/20 rounded text-xs break-all font-mono text-clay">
                      {approveResult.inviteLink}
                    </div>
                    <button
                      onClick={() => {
                        navigator.clipboard.writeText(approveResult.inviteLink || '')
                      }}
                      className="mt-2 text-sm text-amber hover:underline"
                    >
                      Copy to clipboard
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              onClick={() => {
                setApproveResult(null)
                router.refresh()
              }}
              className="w-full py-2 bg-sage text-cream rounded-lg font-semibold hover:bg-sage/90"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* Deny modal */}
      {showDenyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-charcoal/50"
            onClick={() => {
              setShowDenyModal(null)
              setDenyNote('')
            }}
          />

          <div className="relative bg-cream rounded-2xl w-full max-w-md p-6">
            <h2 className="text-lg font-semibold text-charcoal mb-4">
              Deny Claim Request
            </h2>

            <div className="mb-4">
              <label
                htmlFor="denyNote"
                className="block text-sm font-medium text-charcoal mb-1"
              >
                Reason (optional)
              </label>
              <textarea
                id="denyNote"
                value={denyNote}
                onChange={(e) => setDenyNote(e.target.value)}
                rows={3}
                className="w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber resize-none"
                placeholder="This will be included in the email to the claimant..."
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowDenyModal(null)
                  setDenyNote('')
                }}
                className="flex-1 py-2 border border-clay/30 text-clay rounded-lg font-semibold hover:bg-clay/5"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDeny(showDenyModal)}
                disabled={processingId === showDenyModal}
                className="flex-1 py-2 bg-rust text-cream rounded-lg font-semibold hover:bg-rust/90 disabled:opacity-50"
              >
                {processingId === showDenyModal ? 'Denying...' : 'Deny Claim'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
