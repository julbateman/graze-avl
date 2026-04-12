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
        .lte('ends_at', todayEnd.toISOString()) // use ends_at not starts_at so we catch sessions that started yesterday but end today

      if (filter === 'live') {
        query = query.eq('status', 'live')
      } else {
        query = query.in('status', ['live', 'scheduled', 'closed', 'expired'])
      }

      const { data, error: fetchError } = await query
      if (fetchError) throw fetchError

      const thirtyMinutesAgo = new Date(now.getTime() - 30 * 60 * 1000)

      const filteredData = (data as SessionWithDetails[]).filter((session) => {
        // Always drop sessions whose end time has passed by more than 30 min
        if (new Date(session.ends_at) < thirtyMinutesAgo) return false

        // Drop closed/expired sessions older than 30 min
        if ((session.status === 'closed' || session.status === 'expired')) {
          if (session.closed_at && new Date(session.closed_at) < thirtyMinutesAgo) return false
          // If no closed_at but ends_at is past, drop it
          if (!session.closed_at && new Date(session.ends_at) < thirtyMinutesAgo) return false
        }

        return true
      })

      // Normalise status: if a session is marked 'live' but ends_at has passed, treat as closed
      const normalisedData = filteredData.map((session) => {
        if (session.status === 'live' && new Date(session.ends_at) < now) {
          return { ...session, status: 'closed' as const }
        }
        return session
      })

      setSessions(normalisedData)
    } catch (err) {
      setError(err as Error)
    } finally {
      setLoading(false)
    }
  }, [supabase, filter])

  useEffect(() => {
    fetchSessions()

    const channel = supabase
      .channel('truck_sessions_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'truck_sessions' },
        async () => { fetchSessions() })
      .subscribe()

    return () => { supabase.removeChannel(channel) }
  }, [supabase, fetchSessions])

  return { sessions, loading, error, refetch: fetchSessions }
}
