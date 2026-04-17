import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  // Check authentication
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/auth/login')
  }

  // Check if user is admin
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single<{ is_admin: boolean }>()

  if (!profile || !profile.is_admin) {
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-cream">
      {/* Admin header */}
      <header className="bg-charcoal text-cream">
        <div className="max-w-4xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link href="/admin" className="font-semibold">
            Graze AVL Admin
          </Link>
          <nav className="flex items-center gap-4 text-sm">
            <Link href="/admin/trucks" className="hover:text-amber">Trucks</Link>
            <Link href="/admin/venues" className="hover:text-amber">Venues</Link>
            <Link href="/admin/schedules" className="hover:text-amber">Schedules</Link>
            <Link href="/admin/claims" className="hover:text-amber">Claims</Link>
            <Link href="/admin/seed" className="hover:text-amber">Seed</Link>
            <Link href="/admin/demo" className="hover:text-amber">Demo</Link>
            <Link href="/" className="text-clay hover:text-cream">
              &lt; Back to app
            </Link>
          </nav>
        </div>
      </header>

      {/* Admin content */}
      <main className="max-w-4xl mx-auto px-4 py-8">
        {children}
      </main>
    </div>
  )
}
