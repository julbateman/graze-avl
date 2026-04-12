import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { ensureScheduledSessionsForToday } from '@/lib/ensure-scheduled-sessions'

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single<{ is_admin: boolean }>()

  if (!profile?.is_admin) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  await ensureScheduledSessionsForToday()
  return NextResponse.json({ ok: true })
}
