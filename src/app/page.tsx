import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'
import { LiveMap } from '@/components/map/live-map'
import { SignOutButton } from '@/components/signout-button'
import type { Profile } from '@/types/database'

export default async function HomePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Get user profile if logged in
  let profile: Profile | null = null
  if (user) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    profile = data as Profile | null
  }

  // Get live truck count
  const { count: liveCount } = await supabase
    .from('truck_sessions')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'live')

  return (
    <main className="flex h-full flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-clay/20">
        <Wordmark size="sm" showTagline={false} />
        {liveCount != null && liveCount > 0 && (
          <span className="flex items-center gap-1.5 text-xs font-semibold text-sage">
            <span className="w-1.5 h-1.5 bg-sage rounded-full animate-pulse" />
            {liveCount} live now
          </span>
        )}
        <nav className="flex items-center gap-3">
          {user ? (
            <>
              {profile?.role === 'truck_owner' && (
                <Link
                  href="/owner/dashboard"
                  className="text-sm font-semibold text-amber hover:text-amber/80"
                >
                  Dashboard
                </Link>
              )}
              <Link
                href="/favorites"
                className="text-sm font-semibold text-clay hover:text-charcoal"
              >
                Favorites
              </Link>
              <SignOutButton className="text-sm font-semibold text-clay hover:text-charcoal" />
            </>
          ) : (
            <>
              <Link
                href="/auth/login"
                className="text-sm font-semibold text-clay hover:text-charcoal"
              >
                Sign in
              </Link>
              <Link
                href="/auth/signup"
                className="rounded-lg bg-amber px-3 py-1.5 text-sm font-semibold text-cream hover:bg-amber/90"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </header>

      {/* Live Map */}
      <LiveMap userId={user?.id} />
    </main>
  )
}
