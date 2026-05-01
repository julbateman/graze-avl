import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const query = searchParams.get('q')?.trim()

  if (!query || query.length < 2) {
    return NextResponse.json({ trucks: [] })
  }

  const supabase = await createClient()

  // Search for unclaimed trucks matching the query
  const { data: trucks, error } = await supabase
    .from('trucks')
    .select('id, name, cuisine_type, photo_url')
    .eq('claimed', false)
    .ilike('name', `%${query}%`)
    .order('name')
    .limit(10)

  if (error) {
    console.error('Truck search error:', error)
    return NextResponse.json({ error: 'Search failed' }, { status: 500 })
  }

  return NextResponse.json({ trucks: trucks ?? [] })
}
