'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'
import { useStoredFlag } from '@/hooks/use-stored-flag'

const STORAGE_KEY = 'graze-welcome-dismissed'

export function WelcomeModal() {
  // Permanently dismissed (persisted) vs. closed for this visit only.
  const [dismissedForever, dismissForever] = useStoredFlag(STORAGE_KEY)
  const [closed, setClosed] = useState(false)
  const [dontShowAgain, setDontShowAgain] = useState(false)

  const handleClose = () => {
    if (dontShowAgain) dismissForever()
    setClosed(true)
  }

  if (dismissedForever || closed) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-charcoal/60" />

      {/* Modal */}
      <div className="relative bg-cream rounded-2xl w-full max-w-sm p-6 text-center shadow-xl">
        <button
          onClick={handleClose}
          className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-clay hover:text-charcoal transition-colors"
          aria-label="Close"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        <div className="mb-4">
          <Wordmark size="lg" centered />
        </div>

        <h1 className="text-xl font-semibold text-charcoal mb-3">
          Welcome to Graze AVL
        </h1>

        <p className="text-clay mb-4">
          Your real-time guide to Asheville&apos;s food truck scene. Find out where trucks are right now and never miss your favorites.
        </p>

        <div className="bg-amber/10 rounded-lg p-3 mb-5">
          <p className="text-sm text-charcoal">
            We&apos;re just getting started! More trucks are joining every week. Know a truck we&apos;re missing?
          </p>
        </div>

        <div className="space-y-3">
          <button
            onClick={handleClose}
            className="w-full py-3 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90 transition-colors"
          >
            Explore the Map
          </button>

          <Link
            href="/suggest"
            onClick={handleClose}
            className="block w-full py-3 border border-amber text-amber rounded-lg font-semibold hover:bg-amber/10 transition-colors"
          >
            Suggest a Truck
          </Link>

          <Link
            href="/for-trucks"
            onClick={handleClose}
            className="block w-full py-3 border border-amber text-amber rounded-lg font-semibold hover:bg-amber/10 transition-colors"
          >
            Own a Truck? Get Listed
          </Link>
        </div>

        {/* Don't show again checkbox */}
        <label className="flex items-center justify-center gap-2 mt-4 cursor-pointer">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(e) => setDontShowAgain(e.target.checked)}
            className="w-4 h-4 rounded border-clay/30 text-amber focus:ring-amber"
          />
          <span className="text-sm text-clay">Don&apos;t show this again</span>
        </label>
      </div>
    </div>
  )
}
