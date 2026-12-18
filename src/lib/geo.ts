import type { LatLng, TravelMode } from '../types'

const EARTH_RADIUS_M = 6_371_000

export function haversineMeters(a: LatLng, b: LatLng): number {
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(b.lat - a.lat)
  const dLng = toRad(b.lng - a.lng)
  const h =
    Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(h))
}

/** Rough average speeds (m/s) used when real routing data is unavailable. */
const FALLBACK_SPEED: Record<TravelMode, number> = {
  WALKING: 4.8 / 3.6,
  BICYCLING: 14 / 3.6,
  DRIVING: 28 / 3.6,
  TRANSIT: 18 / 3.6,
}
/** Streets are not straight lines: inflate crow-flies distance a bit. */
const DETOUR_FACTOR = 1.3

export function estimateLeg(a: LatLng, b: LatLng, mode: TravelMode) {
  const distanceMeters = haversineMeters(a, b) * DETOUR_FACTOR
  return { distanceMeters, durationSeconds: distanceMeters / FALLBACK_SPEED[mode] }
}

export function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`
  return `${(meters / 1000).toFixed(meters < 10_000 ? 1 : 0)} km`
}

export function formatDuration(seconds: number): string {
  const totalMin = Math.max(1, Math.round(seconds / 60))
  if (totalMin < 60) return `${totalMin} min`
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  return m ? `${h} h ${m} min` : `${h} h`
}
