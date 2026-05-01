'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Wordmark } from '@/components/wordmark'
import { createClient } from '@/lib/supabase/client'
import type { TruckSuggestion, Profile } from '@/types/database'

type SuggestionWithProfile = TruckSuggestion & {
  profile: Profile
}

type SuggestionsClientProps = {
  initialSuggestions: SuggestionWithProfile[]
}

export function SuggestionsClient({ initialSuggestions }: SuggestionsClientProps) {
  const [suggestions, setSuggestions] = useState(initialSuggestions)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const router = useRouter()
  const supabase = createClient()

  const handleDismiss = async (id: string) => {
    setProcessingId(id)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase as any)
        .from('truck_suggestions')
        .update({
          status: 'dismissed',
          reviewed_at: new Date().toISOString(),
        })
        .eq('id', id)

      if (error) throw error

      setSuggestions(suggestions.filter(s => s.id !== id))
    } catch (err) {
      console.error('Error dismissing suggestion:', err)
    } finally {
      setProcessingId(null)
    }
  }

  const handleAddTruck = (suggestion: SuggestionWithProfile) => {
    // Build query params for the seed form
    const params = new URLSearchParams()
    params.set('name', suggestion.truck_name)
    if (suggestion.website_url) {
      params.set('website', suggestion.website_url)
    }
    if (suggestion.social_handle) {
      // Add social handle to website if no website provided
      if (!suggestion.website_url) {
        params.set('website', suggestion.social_handle)
      }
    }
    params.set('suggestion_id', suggestion.id)

    router.push(`/admin/seed?${params.toString()}`)
  }

  return (
    <div className="min-h-screen bg-cream">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-clay/20">
        <Wordmark size="sm" />
        <nav className="flex items-center gap-3">
          <Link
            href="/admin"
            className="text-sm font-semibold text-clay hover:text-charcoal"
          >
            Dashboard
          </Link>
          <Link
            href="/"
            className="text-sm font-semibold text-clay hover:text-charcoal"
          >
            View Map
          </Link>
        </nav>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6">
        <h1 className="text-2xl font-semibold text-charcoal mb-6">
          Truck Suggestions
        </h1>

        {suggestions.length === 0 ? (
          <div className="bg-white rounded-xl border border-clay/20 p-8 text-center">
            <p className="text-clay">No pending suggestions</p>
          </div>
        ) : (
          <div className="space-y-4">
            {suggestions.map((suggestion) => (
              <div
                key={suggestion.id}
                className="bg-white rounded-xl border border-clay/20 p-4"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-charcoal text-lg">
                      {suggestion.truck_name}
                    </h3>

                    {(suggestion.social_handle || suggestion.website_url) && (
                      <div className="mt-1 flex flex-wrap gap-2">
                        {suggestion.social_handle && (
                          <span className="text-sm text-amber">
                            {suggestion.social_handle}
                          </span>
                        )}
                        {suggestion.website_url && (
                          <a
                            href={suggestion.website_url.startsWith('http') ? suggestion.website_url : `https://${suggestion.website_url}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-amber hover:underline"
                          >
                            {suggestion.website_url}
                          </a>
                        )}
                      </div>
                    )}

                    {suggestion.usual_location && (
                      <p className="mt-2 text-sm text-clay">
                        <span className="font-medium">Usually at:</span> {suggestion.usual_location}
                      </p>
                    )}

                    <div className="mt-3 pt-3 border-t border-clay/10">
                      <p className="text-xs text-clay">
                        Suggested by{' '}
                        <span className="font-medium">
                          {suggestion.profile?.display_name || 'Unknown'}
                        </span>
                        {' · '}
                        {new Date(suggestion.created_at).toLocaleDateString([], {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => handleAddTruck(suggestion)}
                      disabled={processingId === suggestion.id}
                      className="px-4 py-2 bg-sage text-cream rounded-lg text-sm font-semibold hover:bg-sage/90 disabled:opacity-50"
                    >
                      Add Truck
                    </button>
                    <button
                      onClick={() => handleDismiss(suggestion.id)}
                      disabled={processingId === suggestion.id}
                      className="px-4 py-2 border border-clay/30 text-clay rounded-lg text-sm font-medium hover:border-clay/50 disabled:opacity-50"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  )
}
