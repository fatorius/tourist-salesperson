export type LatLng = { lat: number; lng: number }

export type TravelMode = 'WALKING' | 'BICYCLING' | 'DRIVING' | 'TRANSIT'

export interface PlaceInfo {
  id: string
  name: string
  address?: string
  location: LatLng
  photoUrl?: string
  photoAttribution?: { name: string; uri?: string }
  summary?: string
  category?: string
  rating?: number
  ratingCount?: number
  openingHours?: string[]
  website?: string
  mapsUrl?: string
}

export interface Leg {
  distanceMeters: number
  durationSeconds: number
  path: LatLng[]
  /** True when the numbers come from a straight-line estimate instead of the Routes API. */
  estimated: boolean
}

export interface DayPlan {
  /** Ordered places to visit this day (hotel excluded). */
  stops: PlaceInfo[]
  /**
   * legs[i] goes from the previous point to stops[i].
   * With a hotel: legs.length === stops.length + 1 (first leg leaves the hotel, last returns to it).
   * Without:      legs.length === stops.length - 1 and legs[i] goes from stops[i] to stops[i + 1].
   */
  legs: Leg[]
  distanceMeters: number
  durationSeconds: number
}

export interface TripResult {
  days: DayPlan[]
  hotel: PlaceInfo | null
  travelMode: TravelMode
  totalDistanceMeters: number
  totalDurationSeconds: number
  /** Set when some or all distances fell back to straight-line estimates. */
  warning?: string
}

export type PlanningStep = 'matrix' | 'solve' | 'routes'
