import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET() {
  // Admin check
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single<{ is_admin: boolean }>()

  if (!profile?.is_admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // Check env vars (don't expose actual values)
  const hasResendKey = !!process.env.RESEND_API_KEY
  const resendKeyLength = process.env.RESEND_API_KEY?.length || 0
  const resendKeyPrefix = process.env.RESEND_API_KEY?.substring(0, 6) || 'not set'

  return NextResponse.json({
    hasResendKey,
    resendKeyLength,
    resendKeyPrefix, // Resend keys start with "re_"
    expectedPrefix: 're_...',
  })
}
