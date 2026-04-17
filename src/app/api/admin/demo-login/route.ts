import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  const supabase = await createClient()

  // Check if current user is admin
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single<{ is_admin: boolean }>()

  if (!profile?.is_admin) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 })
  }

  // Get requested account type
  const { type } = await request.json() as { type: string }

  if (type !== 'customer' && type !== 'owner') {
    return NextResponse.json({ error: 'Invalid account type' }, { status: 400 })
  }

  // Get credentials from server-side env vars
  const account = type === 'customer'
    ? {
        email: process.env.DEMO_CUSTOMER_EMAIL,
        password: process.env.DEMO_CUSTOMER_PASSWORD,
      }
    : {
        email: process.env.DEMO_OWNER_EMAIL,
        password: process.env.DEMO_OWNER_PASSWORD,
      }

  if (!account.email || !account.password) {
    return NextResponse.json(
      { error: `Demo ${type} account not configured on server` },
      { status: 500 }
    )
  }

  // Return credentials to verified admin
  return NextResponse.json({
    email: account.email,
    password: account.password,
  })
}
