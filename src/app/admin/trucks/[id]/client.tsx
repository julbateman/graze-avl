'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import type { Truck } from '@/types/database'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

type Props = {
  truck: Truck
}

export function AdminTruckForm({ truck }: Props) {
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const menuFileInputRef = useRef<HTMLInputElement>(null)

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [name, setName] = useState(truck.name)
  const [cuisineType, setCuisineType] = useState(truck.cuisine_type || '')
  const [description, setDescription] = useState(truck.description || '')
  const [websiteUrl, setWebsiteUrl] = useState(truck.website_url || '')

  // Photo state
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(truck.photo_url || null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  // Menu state
  const [menuMode, setMenuMode] = useState<'link' | 'image'>(
    truck.menu_image_url ? 'image' : 'link'
  )
  const [menuUrl, setMenuUrl] = useState(truck.menu_url || '')
  const [menuFile, setMenuFile] = useState<File | null>(null)
  const [menuPreview, setMenuPreview] = useState<string | null>(truck.menu_image_url || null)
  const [uploadingMenu, setUploadingMenu] = useState(false)

  const handleFileSelect = (file: File, type: 'photo' | 'menu') => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP image')
      return
    }
    if (file.size > MAX_SIZE) {
      setError('Image must be less than 5MB')
      return
    }
    setError(null)

    const reader = new FileReader()
    reader.onloadend = () => {
      if (type === 'photo') {
        setPhotoFile(file)
        setPhotoPreview(reader.result as string)
      } else {
        setMenuFile(file)
        setMenuPreview(reader.result as string)
      }
    }
    reader.readAsDataURL(file)
  }

  const uploadFile = async (file: File, type: 'photo' | 'menu'): Promise<string | null> => {
    const formData = new FormData()
    formData.append('file', file)
    formData.append('truckId', truck.id)
    if (type === 'menu') {
      formData.append('type', 'menu')
    }

    const response = await fetch('/api/admin/upload-truck-photo', {
      method: 'POST',
      body: formData,
    })

    const result = await response.json()
    if (!response.ok) {
      throw new Error(result.error || 'Failed to upload')
    }

    return result.url
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setSuccess(false)

    try {
      let photoUrl = truck.photo_url
      let menuImageUrl = truck.menu_image_url

      // Upload photo if changed
      if (photoFile) {
        setUploadingPhoto(true)
        photoUrl = await uploadFile(photoFile, 'photo')
        setUploadingPhoto(false)
      }

      // Upload menu if changed
      if (menuFile && menuMode === 'image') {
        setUploadingMenu(true)
        menuImageUrl = await uploadFile(menuFile, 'menu')
        setUploadingMenu(false)
      }

      // Update truck via admin API
      const response = await fetch('/api/admin/trucks', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: truck.id,
          name,
          cuisine_type: cuisineType || null,
          description: description || null,
          website_url: websiteUrl || null,
          photo_url: photoUrl,
          menu_url: menuMode === 'link' ? (menuUrl || null) : null,
          menu_image_url: menuMode === 'image' ? menuImageUrl : null,
        }),
      })

      const result = await response.json()
      if (!response.ok) {
        throw new Error(result.error || 'Failed to update truck')
      }

      setSuccess(true)
      router.refresh()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-4 mb-6">
        <Link
          href="/admin/trucks"
          className="text-sm text-clay hover:text-charcoal"
        >
          &lt; Back to trucks
        </Link>
        <h1 className="text-2xl font-semibold text-charcoal">
          Edit: {truck.name}
        </h1>
        {truck.claimed ? (
          <span className="text-xs font-medium text-sage bg-sage/10 px-2 py-1 rounded">
            Claimed
          </span>
        ) : (
          <span className="text-xs font-medium text-amber bg-amber/10 px-2 py-1 rounded">
            Unclaimed
          </span>
        )}
      </div>

      <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-clay/20 p-6 max-w-xl">
        {error && (
          <div className="mb-4 p-3 bg-rust/10 text-rust rounded-lg text-sm">
            {error}
          </div>
        )}

        {success && (
          <div className="mb-4 p-3 bg-sage/10 text-sage rounded-lg text-sm">
            Truck updated successfully!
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
                    <p className="text-xs text-clay mt-1">Click to replace</p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4">
                  <div className="text-3xl mb-2">📷</div>
                  <p className="text-sm text-charcoal font-medium">Click to upload</p>
                  <p className="text-xs text-clay mt-1">JPG, PNG, or WebP up to 5MB</p>
                </div>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0], 'photo')}
                className="hidden"
              />
            </div>
            {uploadingPhoto && (
              <p className="text-xs text-amber mt-1">Uploading photo...</p>
            )}
          </div>

          {/* Name */}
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
            />
          </div>

          {/* Cuisine Type */}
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

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber resize-none"
              placeholder="What makes this truck special..."
            />
          </div>

          {/* Website URL */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">
              Website or Social Link
            </label>
            <input
              type="url"
              value={websiteUrl}
              onChange={(e) => setWebsiteUrl(e.target.value)}
              className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
              placeholder="https://..."
            />
          </div>

          {/* Menu Section */}
          <div>
            <label className="block text-sm font-medium text-charcoal mb-1">
              Menu (optional)
            </label>
            <div className="flex gap-2 mb-2">
              <button
                type="button"
                onClick={() => setMenuMode('link')}
                className={`flex-1 py-1.5 text-sm font-medium rounded-lg border transition-colors ${
                  menuMode === 'link'
                    ? 'bg-amber text-cream border-amber'
                    : 'bg-white text-clay border-clay/30 hover:border-amber'
                }`}
              >
                Link
              </button>
              <button
                type="button"
                onClick={() => setMenuMode('image')}
                className={`flex-1 py-1.5 text-sm font-medium rounded-lg border transition-colors ${
                  menuMode === 'image'
                    ? 'bg-amber text-cream border-amber'
                    : 'bg-white text-clay border-clay/30 hover:border-amber'
                }`}
              >
                Upload Image
              </button>
            </div>

            {menuMode === 'link' ? (
              <input
                type="url"
                value={menuUrl}
                onChange={(e) => setMenuUrl(e.target.value)}
                className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
                placeholder="https://your-menu-link.com"
              />
            ) : (
              <div
                onClick={() => menuFileInputRef.current?.click()}
                className="relative cursor-pointer border-2 border-dashed border-clay/30 rounded-lg p-4 hover:border-amber transition-colors"
              >
                {menuPreview ? (
                  <div className="flex items-center gap-4">
                    <img
                      src={menuPreview}
                      alt="Menu preview"
                      className="w-20 h-20 object-cover rounded-lg"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium text-charcoal">
                        {menuFile ? menuFile.name : 'Current menu'}
                      </p>
                      <p className="text-xs text-clay mt-1">Click to replace</p>
                    </div>
                  </div>
                ) : (
                  <div className="text-center py-2">
                    <div className="text-2xl mb-1">📋</div>
                    <p className="text-sm text-charcoal font-medium">Click to upload menu</p>
                  </div>
                )}
                <input
                  ref={menuFileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0], 'menu')}
                  className="hidden"
                />
              </div>
            )}
            {uploadingMenu && (
              <p className="text-xs text-amber mt-1">Uploading menu...</p>
            )}
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <Link
            href="/admin/trucks"
            className="flex-1 py-2.5 border border-clay/30 rounded-lg font-semibold text-clay hover:bg-clay/5 text-center"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={loading || !name.trim()}
            className="flex-1 py-2.5 bg-amber text-cream rounded-lg font-semibold hover:bg-amber/90 disabled:opacity-50"
          >
            {loading ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  )
}
