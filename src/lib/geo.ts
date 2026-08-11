/**
 * Soft location gate for recommendations.
 *
 * Per docs/product-overview.md: "A customer can only recommend a truck if
 * they've opened the app within a reasonable radius of that truck while it was
 * marked as live. This keeps the system honest without requiring receipt
 * verification."
 */
export const RECOMMEND_RADIUS_M = 300

const EARTH_RADIUS_M = 6_371_000

/** Great-circle distance between two points, in metres. */
export function distanceInMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180

  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2

  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(h)))
}
