import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams
  const name = searchParams.get('name')

  if (!name || name.trim().length < 2) {
    return NextResponse.json({ matches: [] })
  }

  const supabase = await createClient()

  // Search for trucks with similar names (case-insensitive)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: trucks } = await (supabase as any)
    .from('trucks')
    .select('id, name, cuisine_type, photo_url, claimed, owner_id')
    .ilike('name', `%${name.trim()}%`)
    .eq('hidden', false)
    .limit(5)

  // Filter to unclaimed trucks or exact matches
  const matches = (trucks || []).filter((t: { name: string; claimed: boolean }) => {
    const nameMatch = t.name.toLowerCase() === name.trim().toLowerCase()
    // Show unclaimed trucks with similar names, or exact matches regardless of claim status
    return !t.claimed || nameMatch
  })

  return NextResponse.json({ matches })
}
