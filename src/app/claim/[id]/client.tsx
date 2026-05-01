'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'
import { ClaimTruckModal, ClaimSuccessModal } from '@/components/claim-truck-modal'
import { TruckIcon } from '@/components/icons/truck-icon'
import type { Truck } from '@/types/database'

type DirectClaimClientProps = {
  truck: Truck
}

export function DirectClaimClient({ truck }: DirectClaimClientProps) {
  const [showClaimModal, setShowClaimModal] = useState(false)
  const [showSuccess, setShowSuccess] = useState(false)

  return (
    <main className="flex min-h-full flex-col items-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <Wordmark size="lg" centered />
        </div>

        <div className="bg-white rounded-xl border border-clay/20 p-6 text-center">
          {/* Truck photo */}
          <div className="w-24 h-24 mx-auto rounded-xl bg-fern/20 overflow-hidden mb-4">
            {truck.photo_url ? (
              <img
                src={truck.photo_url}
                alt={truck.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-clay">
                <TruckIcon size="xl" />
              </div>
            )}
          </div>

          <h1 className="text-2xl font-semibold text-charcoal mb-1">
            {truck.name}
          </h1>

          {truck.cuisine_type && (
            <p className="text-clay mb-4">{truck.cuisine_type}</p>
          )}

          <p className="text-sm text-clay mb-6">
            Is this your truck? Claim it to manage your presence on Graze AVL.
          </p>

          <button
            onClick={() => setShowClaimModal(true)}
            className="w-full py-3 bg-amber text-cream rounded-lg font-semibold text-lg hover:bg-amber/90 transition-colors"
          >
            Claim This Truck
          </button>
        </div>

        <Link
          href="/"
          className="mt-6 block text-center text-sm text-clay hover:text-charcoal"
        >
          &lt; Back to the map
        </Link>
      </div>

      {/* Claim modal */}
      {showClaimModal && (
        <ClaimTruckModal
          truck={truck}
          onClose={() => setShowClaimModal(false)}
          onSuccess={() => {
            setShowClaimModal(false)
            setShowSuccess(true)
          }}
        />
      )}

      {/* Success modal */}
      {showSuccess && (
        <ClaimSuccessModal onClose={() => setShowSuccess(false)} />
      )}
    </main>
  )
}
