'use client'

import { useState } from 'react'
import type { Truck } from '@/types/database'

type ClaimTruckModalProps = {
  truck: Truck
  onClose: () => void
  onSuccess: () => void
}

export function ClaimTruckModal({ truck, onClose, onSuccess }: ClaimTruckModalProps) {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const response = await fetch('/api/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          truckId: truck.id,
          claimantName: name,
          claimantEmail: email,
          claimantPhone: phone || undefined,
          message: message || undefined,
        }),
      })

      const data = await response.json()

      if (!response.ok) {
        setError(data.error || 'Something went wrong')
        setLoading(false)
        return
      }

      onSuccess()
    } catch {
      setError('Failed to submit claim request')
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-charcoal/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-cream rounded-2xl w-full max-w-md max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-cream border-b border-clay/20 px-4 py-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-charcoal">
            Claim {truck.name}
          </h2>
          <button
            onClick={onClose}
            className="p-1 text-clay hover:text-charcoal"
          >
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <p className="text-sm text-clay">
            Fill out this form and we&apos;ll review your claim within 24 hours. Once approved, you&apos;ll receive an email to set up your account.
          </p>

          <div>
            <label
              htmlFor="claimName"
              className="block text-sm font-medium text-charcoal"
            >
              Your name
            </label>
            <input
              id="claimName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder="Jane Smith"
            />
          </div>

          <div>
            <label
              htmlFor="claimEmail"
              className="block text-sm font-medium text-charcoal"
            >
              Email address
            </label>
            <input
              id="claimEmail"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <label
              htmlFor="claimPhone"
              className="block text-sm font-medium text-charcoal"
            >
              Phone number <span className="text-clay font-normal">(optional)</span>
            </label>
            <input
              id="claimPhone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder="(828) 555-1234"
            />
          </div>

          <div>
            <label
              htmlFor="claimMessage"
              className="block text-sm font-medium text-charcoal"
            >
              Tell us about your truck <span className="text-clay font-normal">(optional)</span>
            </label>
            <textarea
              id="claimMessage"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber resize-none"
              placeholder="Any details that help us verify you're the owner..."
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
            {loading ? 'Submitting...' : 'Submit Claim Request'}
          </button>
        </form>
      </div>
    </div>
  )
}

// Success state modal
export function ClaimSuccessModal({ onClose }: { onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-charcoal/50"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative bg-cream rounded-2xl w-full max-w-sm p-6 text-center">
        <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-sage/20 flex items-center justify-center">
          <svg className="w-8 h-8 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h2 className="text-xl font-semibold text-charcoal mb-2">
          Claim request submitted!
        </h2>

        <p className="text-sm text-clay mb-6">
          We&apos;ll review your request and get back to you within 24 hours. Check your email for confirmation.
        </p>

        <button
          onClick={onClose}
          className="w-full rounded-lg bg-amber px-4 py-2.5 font-semibold text-cream transition-colors hover:bg-amber/90"
        >
          Got it
        </button>
      </div>
    </div>
  )
}
