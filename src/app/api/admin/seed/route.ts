import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { type, data } = body

    const serverSupabase = await createClient()

    // Check if user is admin
    const { data: { user } } = await serverSupabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { data: profile } = await serverSupabase
      .from('profiles')
      .select('is_admin')
      .eq('id', user.id)
      .single<{ is_admin: boolean }>()

    if (!profile?.is_admin) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }

    const adminSupabase = createAdminClient()

    if (type === 'truck') {
      // Create a seeded truck
      const { name, cuisine_type, description, photo_url, instagram_url } = data

      if (!name) {
        return NextResponse.json({ error: 'Name is required' }, { status: 400 })
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: truck, error } = await (adminSupabase as any)
        .from('trucks')
        .insert({
          owner_id: null,
          name,
          cuisine_type: cuisine_type || null,
          description: description || null,
          photo_url: photo_url || null,
          instagram_url: instagram_url || null,
          claimed: false,
          seeded_by: 'admin',
          is_active: true,
        })
        .select()
        .single()

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json({ success: true, data: truck })
    }

    if (type === 'venue') {
      // Create a venue
      const { name, address, category, lat, lng } = data

      if (!name) {
        return NextResponse.json({ error: 'Name is required' }, { status: 400 })
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data: venue, error } = await (adminSupabase as any)
        .from('venues')
        .insert({
          name,
          address: address || null,
          category: category || 'other',
          lat: lat ? parseFloat(lat) : null,
          lng: lng ? parseFloat(lng) : null,
        })
        .select()
        .single()

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json({ success: true, data: venue })
    }

    return NextResponse.json({ error: 'Invalid type' }, { status: 400 })
  } catch (error) {
    console.error('Seed API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}
