import type { Metadata, Viewport } from 'next'
import { Josefin_Sans } from 'next/font/google'
import { Providers } from '@/components/providers'
import './globals.css'

const josefinSans = Josefin_Sans({
  variable: '--font-josefin-sans',
  subsets: ['latin'],
  weight: ['300', '400', '600'],
  display: 'swap',
})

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
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={`${josefinSans.variable} h-full`}>
      <head>
        {/* Wordmark fonts - Fuzzy Bubbles and Big Shoulders Display */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Big+Shoulders+Display:wght@900&family=Fuzzy+Bubbles:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="h-full flex flex-col antialiased">
        <Providers>{children}</Providers>
      </body>
    </html>
  )
}
