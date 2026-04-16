import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'

async function verifyAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: profile } = await supabase
    .from('profiles')
    .select('is_admin')
    .eq('id', user.id)
    .single<{ is_admin: boolean }>()
  if (!profile?.is_admin) return null
  return user
}

export async function POST(request: Request) {
  const admin = await verifyAdmin()
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  try {
    const formData = await request.formData()
    const file = formData.get('file') as File
    const truckId = formData.get('truckId') as string
    const uploadType = (formData.get('type') as string) || 'photo'

    if (!file || !truckId) {
      return NextResponse.json({ error: 'Missing file or truckId' }, { status: 400 })
    }

    if (!['photo', 'menu'].includes(uploadType)) {
      return NextResponse.json({ error: 'Invalid upload type' }, { status: 400 })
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
    console.error('Admin upload error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
