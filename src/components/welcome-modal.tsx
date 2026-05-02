'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'

const STORAGE_KEY = 'graze-welcome-dismissed'

export function WelcomeModal() {
  const [show, setShow] = useState(false)
  const [dontShowAgain, setDontShowAgain] = useState(false)

  useEffect(() => {
    // Check if user has permanently dismissed the modal
    const dismissed = localStorage.getItem(STORAGE_KEY)
    if (!dismissed) {
      setShow(true)
    }
  }, [])

  const handleClose = () => {
    if (dontShowAgain) {
      localStorage.setItem(STORAGE_KEY, 'true')
    }
    setShow(false)
  }

  if (!show) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-charcoal/60" />

      {/* Modal */}
      <div className="relative bg-cream rounded-2xl w-full max-w-sm p-6 text-center shadow-xl">
        <div className="mb-4">
          <Wordmark size="lg" centered />
        </div>

        <h1 className="text-xl font-semibold text-charcoal mb-3">
          Welcome to Graze AVL
        </h1>

        <p className="text-clay mb-4">
          Your real-time guide to Asheville's food truck scene. Find out where trucks are right now and never miss your favorites.
        </p>

        <div className="bg-amber/10 rounded-lg p-3 mb-5">
          <p className="text-sm text-charcoal">
            We're just getting started! More trucks are joining every week. Know a truck we're missing?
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
        </div>

        <div className="mt-4 pt-4 border-t border-clay/20">
          <Link
            href="/for-trucks"
            onClick={handleClose}
            className="text-sm text-clay hover:text-amber transition-colors"
          >
            Own a food truck? <span className="underline underline-offset-2">Get listed</span>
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
          <span className="text-sm text-clay">Don't show this again</span>
        </label>
      </div>
    </div>
  )
}
