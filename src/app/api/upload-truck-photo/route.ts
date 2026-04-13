import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

export async function POST(request: Request) {
  try {
    const supabase = await createClient()

    // Verify user is authenticated
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get form data
    const formData = await request.formData()
    const file = formData.get('file') as File
    const truckId = formData.get('truckId') as string
    const uploadType = (formData.get('type') as string) || 'photo' // 'photo' or 'menu'

    if (!file || !truckId) {
      return NextResponse.json({ error: 'Missing file or truckId' }, { status: 400 })
    }

    if (!['photo', 'menu'].includes(uploadType)) {
      return NextResponse.json({ error: 'Invalid upload type' }, { status: 400 })
    }

    // Verify user owns this truck
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data: truck } = await (supabase as any)
      .from('trucks')
      .select('id, owner_id')
      .eq('id', truckId)
      .single() as { data: { id: string; owner_id: string | null } | null }

    if (!truck || truck.owner_id !== user.id) {
      return NextResponse.json({ error: 'Not authorized to update this truck' }, { status: 403 })
    }

    // Validate file type
    const validTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!validTypes.includes(file.type)) {
      return NextResponse.json({ error: 'Invalid file type' }, { status: 400 })
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      return NextResponse.json({ error: 'File too large' }, { status: 400 })
    }

    // Upload using admin client (bypasses RLS)
    const adminSupabase = createAdminClient()
    const fileExt = file.name.split('.').pop()
    const fileName = uploadType === 'menu' ? 'menu' : 'photo'
    const filePath = `${truckId}/${fileName}.${fileExt}`

    // Convert File to ArrayBuffer then to Buffer
    const arrayBuffer = await file.arrayBuffer()
    const buffer = Buffer.from(arrayBuffer)

    const { error: uploadError } = await adminSupabase.storage
      .from('truck-photos')
      .upload(filePath, buffer, {
        upsert: true,
        contentType: file.type,
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      return NextResponse.json({ error: 'Failed to upload photo' }, { status: 500 })
    }

    // Get public URL
    const { data: { publicUrl } } = adminSupabase.storage
      .from('truck-photos')
      .getPublicUrl(filePath)

    // Update truck with URL
    const updateField = uploadType === 'menu' ? 'menu_image_url' : 'photo_url'
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { error: updateError } = await (adminSupabase as any)
      .from('trucks')
      .update({ [updateField]: publicUrl })
      .eq('id', truckId)

    if (updateError) {
      console.error('Update error:', updateError)
      return NextResponse.json({ error: 'Failed to update truck' }, { status: 500 })
    }

    return NextResponse.json({ success: true, url: publicUrl, type: uploadType })
  } catch (error) {
    console.error('Upload route error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
