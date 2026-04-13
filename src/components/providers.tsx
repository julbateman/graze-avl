'use client'

import { ToastProvider } from './toast'
import { DevBanner } from './dev-banner'
import type { ReactNode } from 'react'

export function Providers({ children }: { children: ReactNode }) {
  return (
    <ToastProvider>
      <DevBanner />
      {children}
    </ToastProvider>
  )
}
