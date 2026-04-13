'use client'

import { useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Truck } from '@/types/database'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

type TruckFormProps = {
  truck?: Truck
  onSuccess: (truck: Truck) => void
  onCancel: () => void
}

export function TruckForm({ truck, onSuccess, onCancel }: TruckFormProps) {
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState(truck?.name || '')
  const [cuisineType, setCuisineType] = useState(truck?.cuisine_type || '')
  const [description, setDescription] = useState(truck?.description || '')
  const [instagramUrl, setInstagramUrl] = useState(truck?.instagram_url || '')

  // Photo state
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(truck?.photo_url || null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  const handleFileSelect = (file: File) => {
    // Validate type
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP image')
      return
    }

    // Validate size
    if (file.size > MAX_SIZE) {
      setError('Image must be less than 5MB')
      return
    }

    setError(null)
    setPhotoFile(file)

    // Create preview
    const reader = new FileReader()
    reader.onloadend = () => {
      setPhotoPreview(reader.result as string)
    }
    reader.readAsDataURL(file)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleFileSelect(file)
  }

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelect(file)
  }

  const uploadPhoto = async (truckId: string): Promise<string | null> => {
    if (!photoFile) return truck?.photo_url || null

    setUploadingPhoto(true)

    // Upload to Supabase Storage
    const fileExt = photoFile.name.split('.').pop()
    const filePath = `${truckId}/photo.${fileExt}`

    const { error: uploadError } = await supabase.storage
      .from('truck-photos')
      .upload(filePath, photoFile, {
        upsert: true,
        contentType: photoFile.type,
      })

    if (uploadError) {
      console.error('Upload error:', uploadError)
      setUploadingPhoto(false)
      throw new Error('Failed to upload photo')
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from('truck-photos')
      .getPublicUrl(filePath)

    setUploadingPhoto(false)
    return publicUrl
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setError('Not authenticated')
      setLoading(false)
      return
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const client = supabase as any

    try {
      if (truck) {
        // Upload photo first if there's a new one
        let photoUrl = truck.photo_url
        if (photoFile) {
          photoUrl = await uploadPhoto(truck.id)
        }

        // Update existing truck
        const { data, error: updateError } = await client
          .from('trucks')
          .update({
            name,
            cuisine_type: cuisineType || null,
            description: description || null,
            instagram_url: instagramUrl || null,
            photo_url: photoUrl,
          })
          .eq('id', truck.id)
          .select()
          .single()

        if (updateError) {
          setError(updateError.message)
          setLoading(false)
          return
        }

        onSuccess(data as Truck)
      } else {
        // Create new truck first (need ID for photo path)
        const { data: newTruck, error: insertError } = await client
          .from('trucks')
          .insert({
            owner_id: user.id,
            name,
            cuisine_type: cuisineType || null,
            description: description || null,
            instagram_url: instagramUrl || null,
          })
          .select()
          .single()

        if (insertError) {
          setError(insertError.message)
          setLoading(false)
          return
        }

        // Upload photo if selected
        if (photoFile) {
          const photoUrl = await uploadPhoto(newTruck.id)

          // Update truck with photo URL
          const { data: updatedTruck, error: photoUpdateError } = await client
            .from('trucks')
            .update({ photo_url: photoUrl })
            .eq('id', newTruck.id)
            .select()
            .single()

          if (photoUpdateError) {
            console.error('Failed to update photo URL:', photoUpdateError)
          }

          onSuccess((updatedTruck || newTruck) as Truck)
        } else {
          onSuccess(newTruck as Truck)
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="bg-cream rounded-xl border border-clay/20 p-6">
      <h2 className="text-lg font-semibold text-charcoal mb-4">
        {truck ? 'Edit Your Truck' : 'Add Your Truck'}
      </h2>

      {error && (
        <div className="mb-4 p-3 bg-rust/10 text-rust rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {/* Photo Upload */}
        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Truck Photo
          </label>
          <div
            onClick={() => fileInputRef.current?.click()}
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
            className="relative cursor-pointer border-2 border-dashed border-clay/30 rounded-lg p-4 hover:border-amber transition-colors"
          >
            {photoPreview ? (
              <div className="flex items-center gap-4">
                <img
                  src={photoPreview}
                  alt="Truck preview"
                  className="w-20 h-20 object-cover rounded-lg"
                />
                <div className="flex-1">
                  <p className="text-sm font-medium text-charcoal">
                    {photoFile ? photoFile.name : 'Current photo'}
                  </p>
                  <p className="text-xs text-clay mt-1">
                    Click or drag to replace
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-center py-4">
                <div className="text-3xl mb-2">📷</div>
                <p className="text-sm text-charcoal font-medium">
                  Click or drag to upload
                </p>
                <p className="text-xs text-clay mt-1">
                  JPG, PNG, or WebP up to 5MB
                </p>
              </div>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />
          </div>
          {uploadingPhoto && (
            <p className="text-xs text-amber mt-1">Uploading photo...</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Truck Name *
          </label>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
            placeholder="e.g. Taco Mundo"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Cuisine Type
          </label>
          <input
            type="text"
            value={cuisineType}
            onChange={(e) => setCuisineType(e.target.value)}
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
            placeholder="e.g. Mexican, BBQ, Thai"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber resize-none"
            placeholder="Tell customers what makes your truck special..."
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Instagram URL
          </label>
          <input
            type="url"
            value={instagramUrl}
            onChange={(e) => setInstagramUrl(e.target.value)}
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
            placeholder="https://instagram.com/yourtruck"
          />
        </div>
      </div>

      <div className="flex gap-3 mt-6">
        <button
          type="button"
          onClick={onCancel}
          className="flex-1 py-2.5 border border-clay/30 rounded-lg font-semibold text-clay hover:bg-clay/5"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading || !name.trim()}
          className="flex-1 py-2.5 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90 disabled:opacity-50"
        >
          {loading ? 'Saving...' : truck ? 'Save Changes' : 'Create Truck'}
        </button>
      </div>
    </form>
  )
}
