/**
 * Client-side guard for what may appear on the public map.
 *
 * The cron job closes stale sessions every five minutes, but the map should not
 * depend on it having run: if a session's end time has passed, the pin goes
 * away immediately. This is the second half of the auto-close trust mechanism.
 *
 * A `scheduled` session whose start time has passed is still shown, as a
 * muted "scheduled" pin. It is never treated as live: only the owner tapping
 * "Go live" makes a truck read as live.
 */
export type VisibilityCheckSession = {
  ends_at: string
  truck?: { hidden: boolean | null } | null
  venue?: { hidden: boolean | null } | null
}

export function isVisibleOnMap(session: VisibilityCheckSession, now: Date): boolean {
  if (session.truck?.hidden) return false
  if (session.venue?.hidden) return false
  return new Date(session.ends_at).getTime() > now.getTime()
}
