import { GOOGLE_MAPS_API_KEY } from '../config'
import type { LatLng, PlaceInfo } from '../types'

export const PLACE_FIELDS = [
  'id',
  'displayName',
  'formattedAddress',
  'location',
  'viewport',
  'types',
  'photos',
  'editorialSummary',
  'rating',
  'userRatingCount',
  'primaryTypeDisplayName',
  'regularOpeningHours',
  'websiteURI',
  'googleMapsURI',
]

const AREA_TYPES = new Set([
  'locality',
  'postal_town',
  'administrative_area_level_1',
  'administrative_area_level_2',
  'administrative_area_level_3',
  'country',
])

/** True for cities, regions and countries: things you centre the map on rather than visit. */
export function isArea(place: google.maps.places.Place): boolean {
  return (place.types ?? []).some((t) => AREA_TYPES.has(t))
}

export function toPlaceInfo(place: google.maps.places.Place): PlaceInfo {
  const loc = place.location
  if (!loc) throw new Error('This place has no location')
  const photo = place.photos?.[0]
  const author = photo?.authorAttributions?.[0]

  return {
    id: place.id,
    name: place.displayName ?? 'Unnamed place',
    address: place.formattedAddress ?? undefined,
    location: { lat: loc.lat(), lng: loc.lng() },
    photoUrl: photo?.getURI({ maxWidth: 800, maxHeight: 500 }),
    photoAttribution: author ? { name: author.displayName, uri: author.uri ?? undefined } : undefined,
    summary: place.editorialSummary ?? undefined,
    category: place.primaryTypeDisplayName ?? undefined,
    rating: place.rating ?? undefined,
    ratingCount: place.userRatingCount ?? undefined,
    openingHours: place.regularOpeningHours?.weekdayDescriptions,
    website: place.websiteURI ?? undefined,
    mapsUrl: place.googleMapsURI ?? undefined,
  }
}

/** Street View Static image, used when a place has no photos. */
export function streetViewUrl({ lat, lng }: LatLng, size = '640x400'): string {
  const params = new URLSearchParams({
    size,
    location: `${lat},${lng}`,
    fov: '80',
    source: 'outdoor',
    return_error_code: 'true',
    key: GOOGLE_MAPS_API_KEY,
  })
  return `https://maps.googleapis.com/maps/api/streetview?${params}`
}

/** Google's weekdayDescriptions start on Monday; Date#getDay starts on Sunday. */
export function todaysHours(hours?: string[]): string | undefined {
  if (!hours?.length) return undefined
  return hours[(new Date().getDay() + 6) % 7]
}
