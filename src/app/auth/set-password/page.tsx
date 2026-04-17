'use client'

import { useState, Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useSearchParams } from 'next/navigation'
import { Wordmark } from '@/components/wordmark'

function SetPasswordForm() {
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  const tokenHash = searchParams.get('token_hash')
  const claimId = searchParams.get('claim_id')
  const truckId = searchParams.get('truck_id')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)

    if (password.length < 6) {
      setError('Password must be at least 6 characters')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match')
      return
    }

    if (!tokenHash) {
      setError('Invalid invite link')
      return
    }

    setLoading(true)

    // Verify the invite token - this creates/logs in the user
    const { error: verifyError } = await supabase.auth.verifyOtp({
      type: 'invite',
      token_hash: tokenHash,
    })

    if (verifyError) {
      setError(verifyError.message)
      setLoading(false)
      return
    }

    // Update the user's password
    const { error: updateError } = await supabase.auth.updateUser({
      password: password,
    })

    if (updateError) {
      setError(updateError.message)
      setLoading(false)
      return
    }

    // Complete the claim flow via API (uses admin client for RLS)
    if (claimId && truckId) {
      const claimResponse = await fetch('/api/claim/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ claimId, truckId }),
      })

      if (!claimResponse.ok) {
        const data = await claimResponse.json()
        console.error('Claim error:', data.error)
        // Continue to dashboard anyway - they can sort it out there
      }
    }

    // Redirect to dashboard
    router.push('/owner/dashboard')
    router.refresh()
  }

  if (!tokenHash) {
    return (
      <main className="flex min-h-full flex-col items-center justify-center px-4 py-12">
        <div className="w-full max-w-sm text-center">
          <Wordmark size="lg" centered />
          <p className="mt-6 text-rust">Invalid or expired invite link.</p>
        </div>
      </main>
    )
  }

  return (
    <main className="flex min-h-full flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <Wordmark size="lg" centered />
        </div>

        <h1 className="text-xl font-semibold text-charcoal text-center mb-2">
          Set Your Password
        </h1>
        <p className="text-sm text-clay text-center mb-6">
          Create a password to complete your account setup.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="password"
              className="block text-sm font-normal text-charcoal"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder="Create a password"
            />
            <p className="mt-1 text-xs text-clay">At least 6 characters</p>
          </div>

          <div>
            <label
              htmlFor="confirmPassword"
              className="block text-sm font-normal text-charcoal"
            >
              Confirm Password
            </label>
            <input
              id="confirmPassword"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder="Confirm your password"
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
            {loading ? 'Setting up...' : 'Complete Setup'}
          </button>
        </form>
      </div>
    </main>
  )
}

export default function SetPasswordPage() {
  return (
    <Suspense
      fallback={
        <main className="flex min-h-full flex-col items-center justify-center px-4 py-12">
          <Wordmark size="lg" centered />
        </main>
      }
    >
      <SetPasswordForm />
    </Suspense>
  )
}
