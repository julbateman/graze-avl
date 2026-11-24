import Link from 'next/link'
import { Wordmark } from '@/components/wordmark'

export default function ContactPage() {
  return (
    <main className="flex min-h-full flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md text-center">
        <div className="mb-8">
          <Wordmark size="lg" centered />
        </div>

        <h1 className="text-2xl font-semibold text-charcoal mb-4">
          Get in Touch!
        </h1>

        <p className="text-clay mb-6">
          Graze AVL is Asheville-born, built to help food truck fans find their favorites and help owners find their people.
        </p>

        <p className="text-clay mb-8">
          Have questions, feedback, or just want to say hey? We&apos;d love to hear from you.
        </p>

        <a
          href="mailto:admin@graze-avl.com"
          className="inline-flex items-center gap-2 px-6 py-3 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90 transition-colors"
        >
          <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
          admin@graze-avl.com
        </a>

        <Link
          href="/"
          className="mt-8 block text-sm text-clay hover:text-charcoal"
        >
          &lt; Back to the map
        </Link>
      </div>
    </main>
  )
}
