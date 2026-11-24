import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'
import { LiveMap } from '@/components/map/live-map'
import { SignOutButton } from '@/components/signout-button'
import { WelcomeModal } from '@/components/welcome-modal'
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

  // Session housekeeping runs on a schedule (see /api/cron/cleanup and
  // .github/workflows/session-cleanup.yml), not here. Doing it during render meant three admin writes
  // before every anonymous page load, and no cleanup at all overnight.
  //
  // The "N trucks live now" strip is rendered by LiveMap from the same
  // sessions as the pins. It used to be a separate server-side count, which
  // included hidden trucks and never updated after page load.

  return (
    <main className="flex h-full flex-col">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-2 border-b border-clay/20">
        <Wordmark size="sm" />
        <nav className="flex items-center gap-3">
          {user ? (
            <>
              {profile?.is_admin && (
                <Link
                  href="/admin"
                  className="text-sm font-semibold text-rust hover:text-rust/80"
                >
                  Admin
                </Link>
              )}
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
              <Link
                href="/profile"
                className="text-sm font-semibold text-clay hover:text-charcoal"
              >
                Profile
              </Link>
              <Link
                href="/contact"
                className="text-sm font-semibold text-clay hover:text-charcoal"
              >
                Contact Us
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/contact"
                className="text-sm font-semibold text-clay hover:text-charcoal"
              >
                Contact Us
              </Link>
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

      {/* Live Map (includes the live count strip) */}
      <LiveMap userId={user?.id} />

      {/* Welcome modal for new visitors */}
      <WelcomeModal />
    </main>
  )
}
