import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    // Check if user is authenticated
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { truckName, socialHandle, websiteUrl, usualLocation } = body

    if (!truckName?.trim()) {
      return NextResponse.json({ error: 'Truck name is required' }, { status: 400 })
    }

    // Create suggestion
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: suggestion, error } = await (supabase as any)
      .from('truck_suggestions')
      .insert({
        user_id: user.id,
        truck_name: truckName.trim(),
        social_handle: socialHandle?.trim() || null,
        website_url: websiteUrl?.trim() || null,
        usual_location: usualLocation?.trim() || null,
        status: 'pending',
      })
      .select()
      .single()

    if (error) {
      console.error('Error creating suggestion:', error)
      return NextResponse.json({ error: 'Failed to submit suggestion' }, { status: 500 })
    }

    return NextResponse.json({ success: true, suggestion })
  } catch (error) {
    console.error('Suggest error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
