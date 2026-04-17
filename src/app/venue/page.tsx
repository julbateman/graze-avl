import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'

export default function VenueWaitlistPage() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md text-center">
        <Wordmark size="lg" centered />

        <div className="mt-8 rounded-xl border border-clay/20 bg-cream p-8">
          <div className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-sage/20">
            <svg
              className="h-8 w-8 text-sage"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
          </div>

          <h1 className="mt-4 text-2xl font-semibold text-charcoal">
            Venue Dashboard Coming Soon
          </h1>

          <p className="mt-3 text-clay">
            We&apos;re building tools for breweries, taprooms, and event spaces
            to manage their food truck bookings and share their lineup with the
            Asheville community.
          </p>

          <div className="mt-6 rounded-lg bg-fern/10 p-4 text-left">
            <h2 className="font-semibold text-charcoal">What you&apos;ll get:</h2>
            <ul className="mt-2 space-y-2 text-sm text-clay">
              <li className="flex items-start gap-2">
                <span className="mt-1 text-sage">-</span>
                <span>See your full truck appearance history</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 text-sage">-</span>
                <span>Post upcoming truck bookings to your venue page</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 text-sage">-</span>
                <span>Confirm or manage truck tags at your location</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 text-sage">-</span>
                <span>Notify your followers when trucks are booked</span>
              </li>
            </ul>
          </div>

          <form className="mt-6">
            <label
              htmlFor="email"
              className="block text-left text-sm font-normal text-charcoal"
            >
              Get notified when venue accounts launch
            </label>
            <div className="mt-2 flex gap-2">
              <input
                id="email"
                type="email"
                placeholder="your@email.com"
                className="flex-1 rounded-lg border border-clay/30 bg-cream px-3 py-2 text-charcoal placeholder:text-clay/60 focus:border-amber focus:ring-1 focus:ring-amber"
              />
              <button
                type="submit"
                className="rounded-lg bg-amber px-4 py-2 font-semibold text-cream hover:bg-amber/90"
              >
                Notify me
              </button>
            </div>
          </form>
        </div>

        <p className="mt-6 text-sm text-clay">
          Are you a food truck owner?{' '}
          <Link
            href="/auth/signup"
            className="font-semibold text-amber hover:text-amber/80"
          >
            Sign up here
          </Link>
        </p>
      </div>
    </main>
  )
}
