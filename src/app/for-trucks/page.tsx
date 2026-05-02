import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'

export default function ForTrucksPage() {
  return (
    <main className="min-h-full bg-cream">
      {/* Header */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-clay/20">
        <Link href="/">
          <Wordmark size="sm" />
        </Link>
        <nav className="flex items-center gap-3">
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
        </nav>
      </header>

      <div className="max-w-2xl mx-auto px-4 py-12">
        {/* Hero */}
        <div className="text-center mb-12">
          <h1 className="text-3xl font-semibold text-charcoal mb-4">
            Get Your Truck on the Map
          </h1>
          <p className="text-lg text-clay">
            Join Asheville's real-time food truck finder. Let customers know where you are, when you're open, and build your following.
          </p>
        </div>

        {/* Benefits */}
        <div className="space-y-6 mb-12">
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-sage/20 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-charcoal">Real-time visibility</h3>
              <p className="text-clay text-sm">Go live with one tap. Customers see exactly where you are right now.</p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-sage/20 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-charcoal">Easy scheduling</h3>
              <p className="text-clay text-sm">Set your weekly schedule once. Sessions auto-create so customers know when you'll be out.</p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-sage/20 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-charcoal">Build your following</h3>
              <p className="text-clay text-sm">Fans can follow your truck and get notified when you go live.</p>
            </div>
          </div>

          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-full bg-sage/20 flex items-center justify-center flex-shrink-0">
              <svg className="w-5 h-5 text-sage" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <h3 className="font-semibold text-charcoal">Always free</h3>
              <p className="text-clay text-sm">No fees, no subscriptions. We're here to support Asheville's food truck community.</p>
            </div>
          </div>
        </div>

        {/* How it works */}
        <div className="bg-white rounded-xl border border-clay/20 p-6 mb-12">
          <h2 className="text-lg font-semibold text-charcoal mb-4 text-center">
            How to Get Started
          </h2>
          <div className="space-y-4">
            <div className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-amber text-cream text-sm font-semibold flex items-center justify-center flex-shrink-0">1</span>
              <p className="text-clay"><span className="text-charcoal font-medium">Sign up</span> as a truck owner and add your truck details.</p>
            </div>
            <div className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-amber text-cream text-sm font-semibold flex items-center justify-center flex-shrink-0">2</span>
              <p className="text-clay"><span className="text-charcoal font-medium">Set your schedule</span> or go live whenever you're ready to serve.</p>
            </div>
            <div className="flex gap-3">
              <span className="w-6 h-6 rounded-full bg-amber text-cream text-sm font-semibold flex items-center justify-center flex-shrink-0">3</span>
              <p className="text-clay"><span className="text-charcoal font-medium">Show up on the map</span> and let hungry customers find you.</p>
            </div>
          </div>
        </div>

        {/* Already on Graze? */}
        <div className="bg-fern/10 rounded-xl p-6 mb-8 text-center">
          <p className="text-charcoal mb-3">
            Already added by us? You can claim your truck and take control.
          </p>
          <Link
            href="/claim"
            className="inline-block px-4 py-2 border border-sage text-sage rounded-lg font-semibold hover:bg-sage/10 transition-colors"
          >
            Search & Claim Your Truck
          </Link>
        </div>

        {/* CTA */}
        <div className="text-center">
          <Link
            href="/auth/signup"
            className="inline-block px-8 py-3 bg-amber text-cream rounded-lg font-semibold text-lg hover:bg-amber/90 transition-colors"
          >
            Sign Up Now
          </Link>
          <p className="mt-4 text-sm text-clay">
            Questions? <Link href="/contact" className="text-amber hover:underline">Contact us</Link>
          </p>
        </div>
      </div>
    </main>
  )
}
