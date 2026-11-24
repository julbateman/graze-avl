import type { VenueGroup } from './clustering'

/**
 * The subset of a session row the map needs to place a pin. Kept structural so
 * tests don't have to build full database rows.
 */
export type GroupableSession = {
  id: string
  status: string
  truck: { id: string; name: string }
  venue: {
    id: string
    name: string
    lat: number | string | null
    lng: number | string | null
  } | null
}

/**
 * Folds today's sessions into one entry per venue, so three trucks at the same
 * brewery become one pin with a count rather than three stacked pins.
 *
 * Sessions with no venue, or a venue missing coordinates, are left off the map
 * (they still appear in list view). Input order is preserved.
 */
export function groupSessionsByVenue(sessions: GroupableSession[]): VenueGroup[] {
  const byVenue = new Map<string, GroupableSession[]>()

  for (const session of sessions) {
    const venue = session.venue
    if (!venue || !hasCoordinates(venue.lat, venue.lng)) continue

    const bucket = byVenue.get(venue.id)
    if (bucket) bucket.push(session)
    else byVenue.set(venue.id, [session])
  }

  return Array.from(byVenue, ([venueId, group]) => {
    const venue = group[0].venue!
    return {
      venueId,
      venueName: venue.name,
      lat: Number(venue.lat),
      lng: Number(venue.lng),
      sessions: group.map((s) => ({
        id: s.id,
        status: s.status,
        truck: { id: s.truck.id, name: s.truck.name },
      })),
      liveCount: group.filter((s) => s.status === 'live').length,
      totalCount: group.length,
    }
  })
}

/**
 * Postgres numerics can arrive as strings. 0 is a real coordinate, so this
 * checks for a finite number rather than truthiness.
 */
function hasCoordinates(lat: unknown, lng: unknown): boolean {
  if (lat === null || lat === undefined || lat === '') return false
  if (lng === null || lng === undefined || lng === '') return false
  return Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))
}
