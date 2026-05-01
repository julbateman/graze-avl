'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import type { Truck } from '@/types/database'
import { TruckIcon } from '@/components/icons/truck-icon'

type Filter = 'all' | 'unverified' | 'hidden'

export default function AdminTrucksPage() {
  const [trucks, setTrucks] = useState<Truck[]>([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState<Filter>('all')
  const [actionLoading, setActionLoading] = useState<string | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const supabase = createClient()
  const router = useRouter()

  const copyClaimLink = async (truckId: string) => {
    const url = `${window.location.origin}/claim/${truckId}`
    await navigator.clipboard.writeText(url)
    setCopiedId(truckId)
    setTimeout(() => setCopiedId(null), 2000)
  }

  useEffect(() => {
    const fetchTrucks = async () => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { data } = await (supabase as any)
        .from('trucks')
        .select('*')
        .order('created_at', { ascending: false })

      setTrucks(data || [])
      setLoading(false)
    }

    fetchTrucks()
  }, [supabase])

  const filteredTrucks = trucks.filter((t) => {
    if (filter === 'unverified') return !t.verified && !t.hidden
    if (filter === 'hidden') return t.hidden
    return !t.hidden // 'all' shows non-hidden trucks
  })

  const handleToggle = async (truckId: string, field: 'verified' | 'hidden', value: boolean) => {
    setActionLoading(truckId)
    const response = await fetch('/api/admin/trucks', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: truckId, [field]: value }),
    })

    if (response.ok) {
      setTrucks(trucks.map(t =>
        t.id === truckId ? { ...t, [field]: value } : t
      ))
    }
    setActionLoading(null)
  }

  const handleDelete = async (truckId: string) => {
    setActionLoading(truckId)
    const response = await fetch('/api/admin/trucks', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: truckId }),
    })

    if (response.ok) {
      setTrucks(trucks.filter(t => t.id !== truckId))
    }
    setDeleteConfirm(null)
    setActionLoading(null)
  }

  const counts = {
    all: trucks.filter(t => !t.hidden).length,
    unverified: trucks.filter(t => !t.verified && !t.hidden).length,
    hidden: trucks.filter(t => t.hidden).length,
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold text-charcoal">Manage Trucks</h1>
        <Link
          href="/admin/seed"
          className="px-4 py-2 bg-sage text-cream rounded-lg font-semibold hover:bg-sage/90 text-sm"
        >
          + Seed New Truck
        </Link>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-4">
        {(['all', 'unverified', 'hidden'] as Filter[]).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-3 py-1.5 text-sm font-medium rounded-lg transition-colors ${
              filter === f
                ? 'bg-amber text-cream'
                : 'bg-clay/10 text-clay hover:bg-clay/20'
            }`}
          >
            {f === 'all' && `All (${counts.all})`}
            {f === 'unverified' && `Unverified (${counts.unverified})`}
            {f === 'hidden' && `Hidden (${counts.hidden})`}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="p-8 text-center text-clay">Loading...</div>
      ) : filteredTrucks.length === 0 ? (
        <div className="p-8 text-center text-clay">No trucks found</div>
      ) : (
        <div className="space-y-2">
          {filteredTrucks.map((truck) => (
            <TruckRow
              key={truck.id}
              truck={truck}
              loading={actionLoading === truck.id}
              showDeleteConfirm={deleteConfirm === truck.id}
              copied={copiedId === truck.id}
              onToggle={(field, value) => handleToggle(truck.id, field, value)}
              onCopyLink={() => copyClaimLink(truck.id)}
              onDeleteClick={() => setDeleteConfirm(truck.id)}
              onDeleteConfirm={() => handleDelete(truck.id)}
              onDeleteCancel={() => setDeleteConfirm(null)}
            />
          ))}
        </div>
      )}

      {/* Delete confirmation modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div
            className="absolute inset-0 bg-charcoal/50"
            onClick={() => setDeleteConfirm(null)}
          />
          <div className="relative bg-cream rounded-2xl w-full max-w-sm p-6">
            <h2 className="text-lg font-semibold text-charcoal mb-2">Delete Truck?</h2>
            <p className="text-sm text-clay mb-4">
              This will permanently delete this truck and all its sessions. This cannot be undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-2 border border-clay/30 text-clay rounded-lg font-semibold hover:bg-clay/5"
              >
                Cancel
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                disabled={actionLoading === deleteConfirm}
                className="flex-1 py-2 bg-rust text-cream rounded-lg font-semibold hover:bg-rust/90 disabled:opacity-50"
              >
                {actionLoading === deleteConfirm ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

type TruckRowProps = {
  truck: Truck
  loading: boolean
  showDeleteConfirm: boolean
  copied: boolean
  onToggle: (field: 'verified' | 'hidden', value: boolean) => void
  onCopyLink: () => void
  onDeleteClick: () => void
  onDeleteConfirm: () => void
  onDeleteCancel: () => void
}

function TruckRow({ truck, loading, copied, onToggle, onCopyLink, onDeleteClick }: TruckRowProps) {
  return (
    <div className="flex items-center gap-4 bg-white rounded-xl border border-clay/20 p-4">
      {/* Photo */}
      <div className="w-12 h-12 rounded-lg bg-fern/20 flex-shrink-0 overflow-hidden">
        {truck.photo_url ? (
          <img
            src={truck.photo_url}
            alt={truck.name}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-clay">
            <TruckIcon size="md" />
          </div>
        )}
      </div>

      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <p className="font-semibold text-charcoal truncate">{truck.name}</p>
          {truck.verified && (
            <span className="text-sage" title="Verified">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
            </span>
          )}
          {truck.hidden && (
            <span className="text-rust" title="Hidden">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
              </svg>
            </span>
          )}
        </div>
        <p className="text-sm text-clay truncate">
          {truck.cuisine_type || 'No cuisine type'}
        </p>
      </div>

      {/* Status badges */}
      <div className="flex gap-2 flex-shrink-0">
        {!truck.claimed && (
          <button
            onClick={onCopyLink}
            className="text-xs font-medium px-2 py-1 rounded border border-clay/30 text-clay hover:border-amber hover:text-amber transition-colors"
          >
            {copied ? 'Copied!' : 'Copy link'}
          </button>
        )}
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

      {/* Actions */}
      <div className="flex gap-2 flex-shrink-0">
        <button
          onClick={() => onToggle('verified', !truck.verified)}
          disabled={loading}
          className={`px-2 py-1 text-xs font-medium rounded transition-colors disabled:opacity-50 ${
            truck.verified
              ? 'bg-sage/10 text-sage hover:bg-sage/20'
              : 'bg-clay/10 text-clay hover:bg-clay/20'
          }`}
        >
          {truck.verified ? 'Verified' : 'Verify'}
        </button>
        <button
          onClick={() => onToggle('hidden', !truck.hidden)}
          disabled={loading}
          className={`px-2 py-1 text-xs font-medium rounded transition-colors disabled:opacity-50 ${
            truck.hidden
              ? 'bg-rust/10 text-rust hover:bg-rust/20'
              : 'bg-clay/10 text-clay hover:bg-clay/20'
          }`}
        >
          {truck.hidden ? 'Unhide' : 'Hide'}
        </button>
        <button
          onClick={onDeleteClick}
          disabled={loading}
          className="px-2 py-1 text-xs font-medium rounded bg-clay/10 text-rust hover:bg-rust/10 transition-colors disabled:opacity-50"
        >
          Delete
        </button>
        <Link
          href={`/admin/trucks/${truck.id}`}
          className="px-2 py-1 text-xs font-medium text-amber bg-amber/10 hover:bg-amber/20 rounded"
        >
          Edit
        </Link>
      </div>
    </div>
  )
}
