'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'
import type { UserRole } from '@/types/database'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [role, setRole] = useState<UserRole>('customer')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      // Sign up without email confirmation (we handle it ourselves for owners)
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            role,
            display_name: displayName,
          },
        },
      })

      if (signUpError) {
        setError(signUpError.message)
        setLoading(false)
        return
      }

      // Check if email confirmation is required (session will be null)
      if (data.user && !data.session) {
        setError('Please check your email to confirm your account before signing in.')
        setLoading(false)
        return
      }

      // For customers, sign them in and redirect
      if (role === 'customer') {
        // Sign in immediately
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (signInError) {
          setError(signInError.message)
          setLoading(false)
          return
        }

        router.push('/')
        router.refresh()
        return
      }

      // For truck_owner/venue, sign in and redirect to dashboard
      if (data.user && (role === 'truck_owner' || role === 'venue')) {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email,
          password,
        })

        if (signInError) {
          setError(signInError.message)
          setLoading(false)
          return
        }

        router.push('/owner/dashboard')
        router.refresh()
      }
    } catch (err) {
      console.error('Signup error:', err)
      setError('Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  return (
    <main className="flex min-h-full flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8">
          <Wordmark size="lg" centered />
        </div>

        <form onSubmit={handleSignup} className="space-y-4">
          <div>
            <label className="block text-sm font-normal text-charcoal">
              I am a...
            </label>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRole('customer')}
                className={`rounded-lg border px-4 py-3 text-sm font-semibold transition-colors ${
                  role === 'customer'
                    ? 'border-amber bg-amber/10 text-amber'
                    : 'border-clay/30 text-clay hover:border-clay/50'
                }`}
              >
                Food Truck Fan
              </button>
              <button
                type="button"
                onClick={() => setRole('truck_owner')}
                className={`rounded-lg border px-4 py-3 text-sm font-semibold transition-colors ${
                  role === 'truck_owner'
                    ? 'border-amber bg-amber/10 text-amber'
                    : 'border-clay/30 text-clay hover:border-clay/50'
                }`}
              >
                Truck Owner
              </button>
            </div>
            {/* Venue role exists but is waitlist-only in MVP */}
            {role === 'truck_owner' && (
              <p className="mt-2 text-xs text-clay">
                Think we already added your truck?{' '}
                <Link href="/claim" className="text-amber hover:text-amber/80 font-semibold">
                  Search & claim it
                </Link>
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="displayName"
              className="block text-sm font-normal text-charcoal"
            >
              {role === 'truck_owner' ? 'Your name' : 'Display name'}
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              required
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder={
                role === 'truck_owner' ? 'Jane Smith' : 'FoodTruckFan123'
              }
            />
          </div>

          <div>
            <label
              htmlFor="email"
              className="block text-sm font-normal text-charcoal"
            >
              Email
            </label>
            <input
              id="email"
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
            <p className="mt-1 text-xs text-clay">
              At least 6 characters
            </p>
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
            {loading ? 'Creating account...' : 'Create account'}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-clay">
          Already have an account?{' '}
          <Link
            href="/auth/login"
            className="font-semibold text-amber hover:text-amber/80"
          >
            Sign in
          </Link>
        </p>

        <Link
          href="/"
          className="mt-4 block text-center text-sm text-clay hover:text-charcoal"
        >
          &lt; Just browse the map
        </Link>

        <Link
          href="/contact"
          className="mt-2 block text-center text-sm text-clay hover:text-charcoal"
        >
          Contact us
        </Link>
      </div>
    </main>
  )
}
