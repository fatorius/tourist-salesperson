import type { LatLng, TravelMode } from '../types'

export interface CostMatrix {
  distance: number[][]
  duration: number[][]
}

export interface RouteLeg {
  distanceMeters: number
  durationSeconds: number
  path: LatLng[]
}

// Routes API limits per matrix request: 625 elements, or 100 with transit.
const elementLimit = (mode: TravelMode) => (mode === 'TRANSIT' ? 100 : 625)

async function routesLibrary() {
  return (await google.maps.importLibrary('routes')) as google.maps.RoutesLibrary
}

function chunk<T>(items: T[], size: number): { start: number; items: T[] }[] {
  const out = []
  for (let start = 0; start < items.length; start += size) out.push({ start, items: items.slice(start, start + size) })
  return out
}

/**
 * Real travel distance/duration between every pair of points, via the Routes API.
 * Pairs with no route are filled with `fallback`. Throws if the API itself is unavailable.
 */
export async function computeCostMatrix(
  points: LatLng[],
  mode: TravelMode,
  fallback: (i: number, j: number) => { distanceMeters: number; durationSeconds: number },
): Promise<CostMatrix> {
  const { RouteMatrix } = await routesLibrary()
  const n = points.length
  const distance = points.map(() => new Array<number>(n).fill(0))
  const duration = points.map(() => new Array<number>(n).fill(0))

  const limit = elementLimit(mode)
  const destSize = Math.min(n, limit)
  const originSize = Math.max(1, Math.floor(limit / destSize))

  const requests = chunk(points, originSize).flatMap((o) => chunk(points, destSize).map((d) => ({ o, d })))
  await Promise.all(
    requests.map(async ({ o, d }) => {
      const { matrix } = await RouteMatrix.computeRouteMatrix({
        origins: o.items,
        destinations: d.items,
        travelMode: mode,
        fields: ['distanceMeters', 'durationMillis', 'condition'],
      })
      matrix.rows.forEach((row, oi) =>
        row.items.forEach((item, di) => {
          const i = o.start + oi
          const j = d.start + di
          if (i === j) return
          if (item.condition === 'ROUTE_EXISTS' && item.distanceMeters !== undefined) {
            distance[i][j] = item.distanceMeters
            duration[i][j] = (item.durationMillis ?? 0) / 1000
          } else {
            const est = fallback(i, j)
            distance[i][j] = est.distanceMeters
            duration[i][j] = est.durationSeconds
          }
        }),
      )
    }),
  )
  return { distance, duration }
}

/** Turn-by-turn route between two points (only the shape, distance and time are used). */
export async function computeLeg(from: LatLng, to: LatLng, mode: TravelMode): Promise<RouteLeg> {
  const { Route } = await routesLibrary()
  const { routes } = await Route.computeRoutes({
    origin: from,
    destination: to,
    travelMode: mode,
    fields: ['path', 'distanceMeters', 'durationMillis'],
  })
  const route = routes?.[0]
  if (!route?.path?.length) throw new Error('No route found')
  return {
    distanceMeters: route.distanceMeters ?? 0,
    durationSeconds: (route.durationMillis ?? 0) / 1000,
    path: route.path.map((p) => ({ lat: p.lat, lng: p.lng })),
  }
}

/** Run async tasks with a concurrency cap, keeping result order. */
export async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length)
  let next = 0
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++
      results[i] = await fn(items[i], i)
    }
  })
  await Promise.all(workers)
  return results
}
