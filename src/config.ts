export const GOOGLE_MAPS_API_KEY: string = import.meta.env.VITE_GOOGLE_MAPS_API_KEY ?? ''
export const GOOGLE_MAP_ID: string = import.meta.env.VITE_GOOGLE_MAP_ID || 'DEMO_MAP_ID'

/** Where the map starts before the user picks anything. */
export const DEFAULT_CENTER = { lat: 48.8566, lng: 2.3522 }
export const DEFAULT_ZOOM = 12

/** One color per day; reused cyclically if a trip has more days. */
export const DAY_COLORS = [
  '#4f46e5',
  '#e11d48',
  '#059669',
  '#d97706',
  '#0891b2',
  '#9333ea',
  '#db2777',
  '#65a30d',
]

export const dayColor = (dayIndex: number) => DAY_COLORS[dayIndex % DAY_COLORS.length]
