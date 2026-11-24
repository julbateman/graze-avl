'use client'

import { useState, useEffect, useCallback } from 'react'
import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'
import { ClaimTruckModal, ClaimSuccessModal } from '@/components/claim-truck-modal'
import { TruckIcon } from '@/components/icons/truck-icon'
import type { Truck } from '@/types/database'

type SearchResult = {
  id: string
  name: string
  cuisine_type: string | null
  photo_url: string | null
}

export default function ClaimPage() {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<SearchResult[]>([])
  const [loading, setLoading] = useState(false)
  const [searched, setSearched] = useState(false)
  const [selectedTruck, setSelectedTruck] = useState<SearchResult | null>(null)
  const [showSuccess, setShowSuccess] = useState(false)

  const search = useCallback(async (q: string) => {
    if (q.length < 2) {
      setResults([])
      setSearched(false)
      return
    }

    setLoading(true)
    try {
      const response = await fetch(`/api/trucks/search?q=${encodeURIComponent(q)}`)
      const data = await response.json()
      setResults(data.trucks ?? [])
      setSearched(true)
    } catch {
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [])

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      search(query)
    }, 300)

    return () => clearTimeout(timer)
  }, [query, search])

  const handleClaimSuccess = () => {
    setSelectedTruck(null)
    setShowSuccess(true)
    // Clear search after successful claim
    setQuery('')
    setResults([])
    setSearched(false)
  }

  return (
    <main className="flex min-h-full flex-col items-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <Wordmark size="lg" centered />
        </div>

        <h1 className="text-2xl font-semibold text-charcoal text-center mb-2">
          Claim Your Truck
        </h1>
        <p className="text-sm text-clay text-center mb-6">
          Search for your truck to see if it&apos;s already on Graze AVL. If we&apos;ve added it, you can claim it and take control.
        </p>

        {/* Search input */}
        <div className="relative mb-6">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search for your truck..."
            className="w-full rounded-lg border border-clay/30 bg-cream px-4 py-3 pl-12 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
          />
          <svg
            className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-clay"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
            />
          </svg>
        </div>

        {/* Loading state */}
        {loading && (
          <div className="text-center py-4 text-clay">
            Searching...
          </div>
        )}

        {/* Results */}
        {!loading && results.length > 0 && (
          <div className="space-y-3">
            {results.map((truck) => (
              <div
                key={truck.id}
                className="bg-cream border border-clay/20 rounded-lg p-4 flex items-center gap-4"
              >
                {/* Photo */}
                <div className="w-14 h-14 rounded-lg bg-fern/20 flex-shrink-0 overflow-hidden">
                  {truck.photo_url ? (
                    <img
                      src={truck.photo_url}
                      alt={truck.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-clay">
                      <TruckIcon size="md" />
                    </div>
                  )}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-charcoal truncate">
                    {truck.name}
                  </h3>
                  {truck.cuisine_type && (
                    <p className="text-sm text-clay">{truck.cuisine_type}</p>
                  )}
                </div>

                {/* Claim button */}
                <button
                  onClick={() => setSelectedTruck(truck)}
                  className="flex-shrink-0 px-4 py-2 bg-amber text-cream rounded-lg font-semibold text-sm hover:bg-amber/90 transition-colors"
                >
                  Claim
                </button>
              </div>
            ))}
          </div>
        )}

        {/* No results */}
        {!loading && searched && results.length === 0 && (
          <div className="text-center py-8">
            <p className="text-clay mb-4">
              No unclaimed trucks found matching &quot;{query}&quot;
            </p>
            <p className="text-sm text-clay">
              If your truck isn&apos;t listed, you can{' '}
              <Link href="/auth/signup" className="text-amber hover:text-amber/80 font-semibold">
                create an account
              </Link>
              {' '}and add it yourself.
            </p>
          </div>
        )}

        {/* Initial state */}
        {!loading && !searched && (
          <div className="text-center py-8 text-clay text-sm">
            Type at least 2 characters to search
          </div>
        )}

        {/* Back link */}
        <Link
          href="/"
          className="mt-8 block text-center text-sm text-clay hover:text-charcoal"
        >
          &lt; Back to the map
        </Link>
      </div>

      {/* Claim modal */}
      {selectedTruck && (
        <ClaimTruckModal
          truck={selectedTruck as Truck}
          onClose={() => setSelectedTruck(null)}
          onSuccess={handleClaimSuccess}
        />
      )}

      {/* Success modal */}
      {showSuccess && (
        <ClaimSuccessModal onClose={() => setShowSuccess(false)} />
      )}
    </main>
  )
}
