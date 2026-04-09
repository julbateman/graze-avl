'use client'

import { useEffect, useState, useCallback } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Truck, Venue, TruckSession } from '@/types/database'

export type SessionWithDetails = TruckSession & {
  truck: Truck
  venue: Venue | null
}

type FilterMode = 'live' | 'all'

export function useTruckSessions(filter: FilterMode = 'all') {
  const [sessions, setSessions] = useState<SessionWithDetails[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  const supabase = createClient()

  // Fetch initial sessions
  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true)

      // Get today's start and end in UTC
      const now = new Date()
      const todayStart = new Date(now)
      todayStart.setHours(0, 0, 0, 0)
      const todayEnd = new Date(now)
      todayEnd.setHours(23, 59, 59, 999)

      // Build query based on filter
      let query = supabase
        .from('truck_sessions')
        .select(
          `
          *,
          truck:trucks(*),
          venue:venues(*)
        `
        )
        .gte('starts_at', todayStart.toISOString())
        .lte('starts_at', todayEnd.toISOString())

      if (filter === 'live') {
        query = query.eq('status', 'live')
      } else {
        // Include live, scheduled, and recently closed
        query = query.in('status', ['live', 'scheduled', 'closed'])
      }

      const { data, error: fetchError } = await query

      if (fetchError) throw fetchError

      // Filter out closed sessions older than 30 minutes
      const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000)
      const filteredData = (data as SessionWithDetails[]).filter((session) => {
        if (session.status === 'closed' && session.closed_at) {
          return new Date(session.closed_at) > thirtyMinutesAgo
        }
        return true
      })

      setSessions(filteredData)
    } catch (err) {
      setError(err as Error)
    } finally {
      setLoading(false)
    }
  }, [supabase, filter])

  // Set up real-time subscription
  useEffect(() => {
    fetchSessions()

    // Subscribe to changes on truck_sessions
    const channel = supabase
      .channel('truck_sessions_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'truck_sessions',
        },
        async (payload) => {
          // Refetch to get joined data
          // In production, could optimize by updating just the changed record
          fetchSessions()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, fetchSessions])

  return { sessions, loading, error, refetch: fetchSessions }
}
