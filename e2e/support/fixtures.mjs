/**
 * Fixture data for the end-to-end tests, served by mock-supabase.mjs.
 *
 * Times are relative to "now" so the fixtures never go stale. Each entry
 * exists to prove one rule of the map:
 *
 *   - two trucks at one venue      -> one venue pin with a count
 *   - a scheduled truck            -> a muted pin, never counted as live
 *   - a "live" session already past its end time -> no pin at all
 *   - a live session for a hidden truck          -> no pin, not counted
 */

export const VENUES = {
  hiWire: { id: '00000000-0000-4000-8000-0000000000a1', name: 'Hi-Wire RAD', lat: 35.5781, lng: -82.5701 },
  burial: { id: '00000000-0000-4000-8000-0000000000a2', name: 'Burial South Slope', lat: 35.5887, lng: -82.5537 },
  wedge: { id: '00000000-0000-4000-8000-0000000000a3', name: 'Wedge Studios', lat: 35.5868, lng: -82.5664 },
}

export const TRUCKS = {
  taco: { id: '00000000-0000-4000-8000-0000000000b1', name: 'Taco Test Kitchen', cuisine_type: 'Tacos' },
  pho: { id: '00000000-0000-4000-8000-0000000000b2', name: 'Pho Real', cuisine_type: 'Vietnamese' },
  biscuit: { id: '00000000-0000-4000-8000-0000000000b3', name: 'Biscuit Bus', cuisine_type: 'Southern' },
  sandwich: { id: '00000000-0000-4000-8000-0000000000b4', name: 'Scheduled Sandwiches', cuisine_type: 'Deli' },
  stale: { id: '00000000-0000-4000-8000-0000000000b5', name: 'Stale Pin Truck', cuisine_type: 'BBQ' },
  hidden: { id: '00000000-0000-4000-8000-0000000000b6', name: 'Hidden Truck', cuisine_type: 'Pizza', hidden: true },
}

const truckRow = (t) => ({
  owner_id: null,
  description: null,
  photo_url: null,
  website_url: null,
  menu_url: null,
  menu_image_url: null,
  is_active: true,
  recommend_count: 0,
  claimed: true,
  seeded_by: null,
  verified: true,
  hidden: false,
  created_at: '2025-01-01T00:00:00Z',
  ...t,
})

const venueRow = (v) => ({
  address: null,
  category: 'brewery',
  created_by: null,
  claimed_by: null,
  appearance_count: 1,
  last_active_at: null,
  verified: true,
  hidden: false,
  created_at: '2025-01-01T00:00:00Z',
  ...v,
})

/** truck_sessions rows with embedded truck and venue, as PostgREST returns them. */
export function buildSessions(now = new Date()) {
  const at = (minutes) => new Date(now.getTime() + minutes * 60_000).toISOString()

  const session = (n, truck, venue, status, startsIn, endsIn) => ({
    id: `00000000-0000-4000-8000-0000000000c${n}`,
    truck_id: truck.id,
    venue_id: venue.id,
    schedule_id: null,
    status,
    note: null,
    starts_at: at(startsIn),
    ends_at: at(endsIn),
    went_live_at: status === 'live' ? at(startsIn) : null,
    closed_at: null,
    created_at: at(startsIn),
    truck: truckRow(truck),
    venue: venueRow(venue),
  })

  return [
    session(1, TRUCKS.taco, VENUES.hiWire, 'live', -60, 180),
    session(2, TRUCKS.pho, VENUES.burial, 'live', -30, 240),
    session(3, TRUCKS.biscuit, VENUES.burial, 'scheduled', 60, 300),
    session(4, TRUCKS.sandwich, VENUES.wedge, 'scheduled', 90, 240),
    // Still marked live, but its window ended ten minutes ago.
    session(5, TRUCKS.stale, VENUES.wedge, 'live', -240, -10),
    // Live, but an admin has hidden the truck.
    session(6, TRUCKS.hidden, VENUES.hiWire, 'live', -60, 180),
  ]
}
