'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'

export function SuggestForm() {
  const [truckName, setTruckName] = useState('')
  const [socialHandle, setSocialHandle] = useState('')
  const [websiteUrl, setWebsiteUrl] = useState('')
  const [usualLocation, setUsualLocation] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [submitted, setSubmitted] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          truckName,
          socialHandle: socialHandle || undefined,
          websiteUrl: websiteUrl || undefined,
          usualLocation: usualLocation || undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Something went wrong')
        setLoading(false)
        return
      }

      setSubmitted(true)
    } catch {
      setError('Failed to submit suggestion')
      setLoading(false)
    }
  }

  if (submitted) {
    return (
      <main className="flex min-h-full flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-md text-center">
          <div className="mb-8">
            <Wordmark size="lg" centered />
          </div>

          <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-sage/20 flex items-center justify-center">
            <svg className="w-8 h-8 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>

          <h1 className="text-2xl font-semibold text-charcoal mb-2">
            Thanks for the suggestion!
          </h1>
          <p className="text-clay mb-6">
            We&apos;ll review your suggestion and add the truck if we can verify it.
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

  return (
    <main className="flex min-h-full flex-col items-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8">
          <Wordmark size="lg" centered />
        </div>

        <h1 className="text-2xl font-semibold text-charcoal text-center mb-2">
          Suggest a Truck
        </h1>
        <p className="text-sm text-clay text-center mb-6">
          Know a food truck we&apos;re missing? Let us know and we&apos;ll try to add them.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="truckName"
              className="block text-sm font-medium text-charcoal"
            >
              Truck name
            </label>
            <input
              id="truckName"
              type="text"
              value={truckName}
              onChange={(e) => setTruckName(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder="Taco del Rio"
            />
          </div>

          <div>
            <label
              htmlFor="socialHandle"
              className="block text-sm font-medium text-charcoal"
            >
              Social handle <span className="text-clay font-normal">(optional)</span>
            </label>
            <input
              id="socialHandle"
              type="text"
              value={socialHandle}
              onChange={(e) => setSocialHandle(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder="@tacodelrio"
            />
          </div>

          <div>
            <label
              htmlFor="websiteUrl"
              className="block text-sm font-medium text-charcoal"
            >
              Website <span className="text-clay font-normal">(optional)</span>
            </label>
            <input
              id="websiteUrl"
              type="text"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder="https://tacodelrio.com"
            />
          </div>

          <div>
            <label
              htmlFor="usualLocation"
              className="block text-sm font-medium text-charcoal"
            >
              Where do they usually park? <span className="text-clay font-normal">(optional)</span>
            </label>
            <input
              id="usualLocation"
              type="text"
              value={usualLocation}
              onChange={(e) => setUsualLocation(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder="Highland Brewing, Biltmore Village"
            />
          </div>

          {error && (
            <p className="text-sm text-rust" role="alert">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-amber px-4 py-2.5 font-semibold text-cream transition-colors hover:bg-amber/90 disabled:opacity-50"
          >
            {loading ? 'Submitting...' : 'Submit Suggestion'}
          </button>
        </form>

        <Link
          href="/"
          className="mt-6 block text-center text-sm text-clay hover:text-charcoal"
        >
          &lt; Back to the map
        </Link>
      </div>
    </main>
  )
}
