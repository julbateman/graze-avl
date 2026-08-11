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

  const fetchSessions = useCallback(async () => {
    try {
      setLoading(true)

      const now = new Date()
      const todayStart = new Date(now)
      todayStart.setHours(0, 0, 0, 0)
      const todayEnd = new Date(now)
      todayEnd.setHours(23, 59, 59, 999)

      let query = supabase
        .from('truck_sessions')
        .select(`*, truck:trucks(*), venue:venues(*)`)
        .gte('starts_at', todayStart.toISOString())
        .lte('starts_at', todayEnd.toISOString())

      if (filter === 'live') {
        query = query.eq('status', 'live')
      } else {
        // Only show live and scheduled - not closed or expired
        query = query.in('status', ['live', 'scheduled'])
      }

      const { data, error: fetchError } = await query
      if (fetchError) throw fetchError

      // Filter out sessions that have passed their end time or have hidden trucks.
      //
      // A 'scheduled' session is intentionally left as scheduled even once its
      // start time has passed. Only the owner tapping "Go live" makes a truck
      // read as live; the map shows scheduled pins in their own muted state.
      const validSessions = (data as SessionWithDetails[]).filter((session) => {
        // Filter out hidden trucks
        if (session.truck?.hidden) return false
        // Filter out hidden venues
        if (session.venue?.hidden) return false
        // Keep if ends_at is in the future
        const endsAt = new Date(session.ends_at)
        return endsAt > now
      })

      setSessions(validSessions)
    } catch (err) {
      setError(err as Error)
    } finally {
      setLoading(false)
    }
  }, [supabase, filter])

  useEffect(() => {
    fetchSessions()

    // Subscribe to truck_sessions changes
    const sessionsChannel = supabase
      .channel('truck_sessions_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'truck_sessions' },
        async () => { fetchSessions() })
      .subscribe()

    // Subscribe to trucks changes (for deletions, updates)
    const trucksChannel = supabase
      .channel('trucks_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trucks' },
        async () => { fetchSessions() })
      .subscribe()

    // Auto-refresh every 60 seconds to catch status changes
    const refreshInterval = setInterval(() => {
      fetchSessions()
    }, 60000)

    return () => {
      supabase.removeChannel(sessionsChannel)
      supabase.removeChannel(trucksChannel)
      clearInterval(refreshInterval)
    }
  }, [supabase, fetchSessions])

  return { sessions, loading, error, refetch: fetchSessions }
}
