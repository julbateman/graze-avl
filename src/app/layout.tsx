import type { Metadata, Viewport } from 'next'
import { Providers } from '@/components/providers'

// Fonts are self-hosted from npm (Fontsource) rather than fetched from Google:
// next/font/google downloads font files during `next build`, and when that
// download fails, Turbopack fails the whole build. Self-hosting also means
// visitors' browsers make no third-party font requests.
//
// UI font: DM Sans 300 / 400 / 600. Wordmark: Fuzzy Bubbles + Big Shoulders.
import '@fontsource/dm-sans/300'
import '@fontsource/dm-sans/400'
import '@fontsource/dm-sans/600'
import '@fontsource/fuzzy-bubbles/400'
import '@fontsource/fuzzy-bubbles/700'
import '@fontsource/big-shoulders-display/900'
import './globals.css'

export const metadata: Metadata = {
  title: 'Graze AVL - Find Food Trucks in Asheville',
  description:
    'Real-time food truck tracking for Asheville, NC. Find where your favorite trucks are right now.',
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Graze AVL',
  },
  openGraph: {
    title: 'Graze AVL',
    description: 'Real-time food truck tracking for Asheville, NC',
    type: 'website',
    locale: 'en_US',
  },
}

export const viewport: Viewport = {
  themeColor: '#A86912',
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full flex flex-col antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
