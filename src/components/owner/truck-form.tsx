'use client'

import { useState, useRef, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import type { Truck } from '@/types/database'

const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const MAX_SIZE = 5 * 1024 * 1024 // 5MB

type MatchingTruck = {
  id: string
  name: string
  cuisine_type: string | null
  photo_url: string | null
  claimed: boolean
}

type TruckFormProps = {
  truck?: Truck
  onSuccess: (truck: Truck) => void
  onCancel: () => void
}

export function TruckForm({ truck, onSuccess, onCancel }: TruckFormProps) {
  const supabase = createClient()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const menuFileInputRef = useRef<HTMLInputElement>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Duplicate detection
  const [nameMatches, setMatchingTrucks] = useState<MatchingTruck[]>([])
  const [showDuplicateModal, setShowDuplicateModal] = useState(false)
  const [proceedAnyway, setProceedAnyway] = useState(false)

  const [name, setName] = useState(truck?.name || '')
  const [cuisineType, setCuisineType] = useState(truck?.cuisine_type || '')
  const [description, setDescription] = useState(truck?.description || '')
  const [websiteUrl, setWebsiteUrl] = useState(truck?.website_url || '')

  // Photo state
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [photoPreview, setPhotoPreview] = useState<string | null>(truck?.photo_url || null)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  // Menu state
  const [menuMode, setMenuMode] = useState<'link' | 'image'>(
    truck?.menu_image_url ? 'image' : 'link'
  )
  const [menuUrl, setMenuUrl] = useState(truck?.menu_url || '')
  const [menuFile, setMenuFile] = useState<File | null>(null)
  const [menuPreview, setMenuPreview] = useState<string | null>(truck?.menu_image_url || null)
  const [uploadingMenu, setUploadingMenu] = useState(false)

  // Check for duplicate truck names (only when creating new truck)
  useEffect(() => {
    if (truck) return // Don't check when editing
    if (name.trim().length < 3) return

    const checkDuplicates = async () => {
      const response = await fetch(`/api/trucks/check-name?name=${encodeURIComponent(name.trim())}`)
      const { matches } = await response.json()
      setMatchingTrucks(matches || [])
    }

    const timeoutId = setTimeout(checkDuplicates, 500) // Debounce
    return () => clearTimeout(timeoutId)
  }, [name, truck])

  // Derived rather than cleared in the effect: short names never show stale matches.
  const matchingTrucks = name.trim().length < 3 ? [] : nameMatches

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

    // Upload via API route (bypasses storage RLS)
    const formData = new FormData()
    formData.append('file', photoFile)
    formData.append('truckId', truckId)

    const response = await fetch('/api/upload-truck-photo', {
      method: 'POST',
      body: formData,
    })

    const result = await response.json()

    if (!response.ok) {
      console.error('Upload error:', result.error)
      setUploadingPhoto(false)
      throw new Error(result.error || 'Failed to upload photo')
    }

    setUploadingPhoto(false)
    return result.url
  }

  // Menu file handling
  const handleMenuFileSelect = (file: File) => {
    if (!ACCEPTED_TYPES.includes(file.type)) {
      setError('Please upload a JPG, PNG, or WebP image')
      return
    }
    if (file.size > MAX_SIZE) {
      setError('Image must be less than 5MB')
      return
    }
    setError(null)
    setMenuFile(file)
    const reader = new FileReader()
    reader.onloadend = () => setMenuPreview(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleMenuDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const file = e.dataTransfer.files[0]
    if (file) handleMenuFileSelect(file)
  }

  const handleMenuFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleMenuFileSelect(file)
  }

  const uploadMenu = async (truckId: string): Promise<string | null> => {
    if (!menuFile) return truck?.menu_image_url || null
    setUploadingMenu(true)

    const formData = new FormData()
    formData.append('file', menuFile)
    formData.append('truckId', truckId)
    formData.append('type', 'menu')

    const response = await fetch('/api/upload-truck-photo', {
      method: 'POST',
      body: formData,
    })

    const result = await response.json()
    if (!response.ok) {
      setUploadingMenu(false)
      throw new Error(result.error || 'Failed to upload menu')
    }

    setUploadingMenu(false)
    return result.url
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    // Check for duplicates before creating (not when editing)
    if (!truck && matchingTrucks.length > 0 && !proceedAnyway) {
      setShowDuplicateModal(true)
      return
    }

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

        // Upload menu if there's a new one
        let menuImageUrl = truck.menu_image_url
        if (menuFile && menuMode === 'image') {
          menuImageUrl = await uploadMenu(truck.id)
        }

        // Update existing truck
        const { data, error: updateError } = await client
          .from('trucks')
          .update({
            name,
            cuisine_type: cuisineType || null,
            description: description || null,
            website_url: websiteUrl || null,
            photo_url: photoUrl,
            menu_url: menuMode === 'link' ? (menuUrl || null) : null,
            menu_image_url: menuMode === 'image' ? menuImageUrl : null,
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
        // Create new truck first (need ID for photo/menu paths)
        const { data: newTruck, error: insertError } = await client
          .from('trucks')
          .insert({
            owner_id: user.id,
            name,
            cuisine_type: cuisineType || null,
            description: description || null,
            website_url: websiteUrl || null,
            menu_url: menuMode === 'link' ? (menuUrl || null) : null,
          })
          .select()
          .single()

        if (insertError) {
          setError(insertError.message)
          setLoading(false)
          return
        }

        // Upload photo and/or menu if selected
        const updates: Record<string, string | null> = {}

        if (photoFile) {
          updates.photo_url = await uploadPhoto(newTruck.id)
        }

        if (menuFile && menuMode === 'image') {
          updates.menu_image_url = await uploadMenu(newTruck.id)
        }

        if (Object.keys(updates).length > 0) {
          const { data: updatedTruck, error: updateError } = await client
            .from('trucks')
            .update(updates)
            .eq('id', newTruck.id)
            .select()
            .single()

          if (updateError) {
            console.error('Failed to update truck:', updateError)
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
    <>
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
            Website or Social Link
          </label>
          <input
            type="url"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            className="w-full px-3 py-2 border border-clay/30 rounded-lg focus:outline-none focus:border-amber"
            placeholder="https://yourwebsite.com or social link"
          />
        </div>

        {/* Menu Section */}
        <div>
          <label className="block text-sm font-medium text-charcoal mb-1">
            Menu (optional)
          </label>

          {/* Toggle between link and upload */}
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
              onDrop={handleMenuDrop}
              onDragOver={(e) => e.preventDefault()}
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
                    <p className="text-xs text-clay mt-1">
                      Click or drag to replace
                    </p>
                  </div>
                </div>
              ) : (
                <div className="text-center py-2">
                  <div className="text-2xl mb-1">📋</div>
                  <p className="text-sm text-charcoal font-medium">
                    Click or drag to upload menu
                  </p>
                  <p className="text-xs text-clay mt-1">
                    JPG, PNG, or WebP up to 5MB
                  </p>
                </div>
              )}
              <input
                ref={menuFileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleMenuFileChange}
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

      {/* Inline duplicate warning */}
      {!truck && matchingTrucks.length > 0 && !proceedAnyway && (
        <div className="mt-4 p-3 bg-amber/10 border border-amber/30 rounded-lg">
          <p className="text-sm text-charcoal font-medium mb-1">
            A truck with a similar name already exists
          </p>
          <p className="text-xs text-clay">
            If this is your truck, you can claim it instead of creating a new one.
          </p>
        </div>
      )}
    </form>

    {/* Duplicate truck modal */}
    {showDuplicateModal && (
      <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
        <div
          className="absolute inset-0 bg-charcoal/60"
          onClick={() => setShowDuplicateModal(false)}
        />
        <div className="relative bg-cream rounded-2xl w-full max-w-sm p-6 shadow-xl">
          <h2 className="text-lg font-semibold text-charcoal mb-2">
            Is this your truck?
          </h2>
          <p className="text-sm text-clay mb-4">
            We found a truck with a similar name already on Graze:
          </p>

          <div className="space-y-2 mb-4">
            {matchingTrucks.map((match) => (
              <div
                key={match.id}
                className="flex items-center gap-3 p-3 bg-white rounded-lg border border-clay/20"
              >
                {match.photo_url ? (
                  <img
                    src={match.photo_url}
                    alt={match.name}
                    className="w-10 h-10 rounded-lg object-cover"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-lg bg-fern/20 flex items-center justify-center text-clay text-lg">
                    🚚
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-charcoal text-sm truncate">
                    {match.name}
                  </p>
                  {match.cuisine_type && (
                    <p className="text-xs text-clay truncate">{match.cuisine_type}</p>
                  )}
                </div>
                {!match.claimed && (
                  <Link
                    href={`/claim/${match.id}`}
                    className="px-3 py-1.5 bg-sage text-cream text-xs font-semibold rounded-lg hover:bg-sage/90"
                  >
                    Claim
                  </Link>
                )}
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <button
              onClick={() => {
                setProceedAnyway(true)
                setShowDuplicateModal(false)
              }}
              className="w-full py-2.5 border border-clay/30 text-clay rounded-lg font-semibold hover:bg-clay/5"
            >
              This is a different truck
            </button>
            <button
              onClick={() => setShowDuplicateModal(false)}
              className="w-full py-2 text-sm text-clay hover:text-charcoal"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    )}
    </>
  )
}
