'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Wordmark } from '@/components/wordmark'
import type { Profile } from '@/types/database'

type ProfileClientProps = {
  email: string
  profile: Profile
}

export function ProfileClient({ email, profile }: ProfileClientProps) {
  const router = useRouter()
  const supabase = createClient()

  const [displayName, setDisplayName] = useState(profile.display_name || '')
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setMessage(null)

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error } = await (supabase as any)
      .from('profiles')
      .update({ display_name: displayName.trim() || null })
      .eq('id', profile.id)

    if (error) {
      setMessage({ type: 'error', text: 'Failed to save changes' })
    } else {
      setMessage({ type: 'success', text: 'Profile updated!' })
    }

    setSaving(false)
  }

  const handleSignOut = async () => {
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  const roleLabel = profile.role === 'truck_owner' ? 'Truck Owner' : 'Customer'

  return (
    <main className="flex min-h-full flex-col items-center px-4 py-8">
      {/* Header */}
      <div className="w-full max-w-sm mb-8">
        <Link href="/" className="block">
          <Wordmark size="md" centered />
        </Link>
      </div>

      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold text-charcoal mb-6">Profile</h1>

        {/* Role badge */}
        <div className="mb-6">
          <span className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
            profile.role === 'truck_owner'
              ? 'bg-amber/20 text-amber'
              : 'bg-sage/20 text-sage'
          }`}>
            {roleLabel}
          </span>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          {/* Email (read-only) */}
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
              disabled
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-clay/10 px-3 py-2 text-clay cursor-not-allowed"
            />
          </div>

          {/* Display name */}
          <div>
            <label
              htmlFor="displayName"
              className="block text-sm font-normal text-charcoal"
            >
              Display name
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="mt-1 block w-full rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              placeholder="Your name"
            />
          </div>

          {/* Message */}
          {message && (
            <p className={`text-sm ${message.type === 'success' ? 'text-sage' : 'text-rust'}`}>
              {message.text}
            </p>
          )}

          {/* Save button */}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-lg bg-amber px-4 py-2.5 font-semibold text-cream transition-colors hover:bg-amber/90 disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </form>

        {/* Sign out */}
        <div className="mt-8 pt-6 border-t border-clay/20">
          <button
            onClick={handleSignOut}
            className="w-full rounded-lg border border-clay/30 px-4 py-2.5 font-semibold text-clay transition-colors hover:border-rust hover:text-rust"
          >
            Sign out
          </button>
        </div>

        {/* Back to map */}
        <div className="mt-6 text-center">
          <Link
            href="/"
            className="text-sm text-clay hover:text-charcoal"
          >
            Back to map
          </Link>
        </div>
      </div>
    </main>
  )
}
