import { NextResponse } from 'next/server'
import { ensureScheduledSessionsForToday } from '@/lib/ensure-scheduled-sessions'

// Always run fresh — never serve a cached response to the scheduler.
export const dynamic = 'force-dynamic'

/**
 * Session housekeeping: closes sessions past their end time, expires scheduled
 * sessions the owner never confirmed, and creates today's sessions from the
 * recurring weekly schedules.
 *
 * Called every 10 minutes by .github/workflows/session-cleanup.yml, with
 * `Authorization: Bearer $CRON_SECRET`. (Not a Vercel Cron job: the Hobby plan
 * only allows one run per day.)
 *
 * This used to run inside the homepage server component, which meant it fired
 * on every anonymous page load (and never at all overnight).
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET

  if (!secret) {
    console.error('CRON_SECRET is not configured; refusing to run cleanup')
    return NextResponse.json({ error: 'Not configured' }, { status: 500 })
  }

  if (request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const startedAt = Date.now()

  try {
    await ensureScheduledSessionsForToday()
  } catch (error) {
    console.error('Cron cleanup failed:', error)
    return NextResponse.json({ error: 'Cleanup failed' }, { status: 500 })
  }

  return NextResponse.json({
    ok: true,
    durationMs: Date.now() - startedAt,
    ranAt: new Date().toISOString(),
  })
}
