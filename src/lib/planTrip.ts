import type { DayPlan, Leg, PlaceInfo, PlanningStep, TravelMode, TripResult } from '../types'
import { estimateLeg } from './geo'
import { computeCostMatrix, computeLeg, mapLimit, type CostMatrix } from './routing'
import { solveInWorker } from './solveInWorker'

interface PlanOptions {
  places: PlaceInfo[]
  hotel: PlaceInfo | null
  days: number
  travelMode: TravelMode
  onStep?: (step: PlanningStep) => void
}

export async function planTrip({ places, hotel, days, travelMode, onStep }: PlanOptions): Promise<TripResult> {
  // The hotel (when set) is always point 0.
  const points = hotel ? [hotel, ...places] : places
  const coords = points.map((p) => p.location)
  const estimate = (i: number, j: number) => estimateLeg(coords[i], coords[j], travelMode)
  const warnings: string[] = []

  // 1. Travel cost between every pair of points.
  onStep?.('matrix')
  let costs: CostMatrix
  let realCosts = true
  try {
    costs = await computeCostMatrix(coords, travelMode, estimate)
  } catch (err) {
    console.warn('Routes API matrix failed, using straight-line estimates', err)
    realCosts = false
    warnings.push('Travel distances are straight-line estimates (the Routes API could not be reached).')
    const est = coords.map((_, i) => coords.map((_, j) => (i === j ? null : estimate(i, j))))
    costs = {
      distance: est.map((row) => row.map((e) => e?.distanceMeters ?? 0)),
      duration: est.map((row) => row.map((e) => e?.durationSeconds ?? 0)),
    }
  }

  // 2. Solve the TSP (minimising distance) off the main thread.
  onStep?.('solve')
  const order = await solveInWorker({ matrix: costs.distance, hotel: hotel ? 0 : null, days })

  // 3. Fetch the actual street routes for every leg, to draw them on the map.
  onStep?.('routes')
  const pairs = order.flatMap((day, d) => {
    const seq = hotel ? [0, ...day, 0] : day
    return seq.slice(1).map((to, k) => ({ day: d, from: seq[k], to }))
  })

  let routeFailures = 0
  const legs = await mapLimit(pairs, 4, async ({ from, to }): Promise<Leg> => {
    const fallback: Leg = {
      distanceMeters: costs.distance[from][to],
      durationSeconds: costs.duration[from][to],
      path: [coords[from], coords[to]],
      estimated: !realCosts,
    }
    if (!realCosts) return fallback
    try {
      const route = await computeLeg(coords[from], coords[to], travelMode)
      return { ...route, estimated: false }
    } catch {
      routeFailures++
      return fallback
    }
  })
  if (routeFailures) warnings.push(`${routeFailures} leg(s) are drawn as straight lines because no route was found.`)

  const dayPlans: DayPlan[] = order.map((day, d) => {
    const dayLegs = legs.filter((_, i) => pairs[i].day === d)
    return {
      stops: day.map((i) => points[i]),
      legs: dayLegs,
      distanceMeters: dayLegs.reduce((s, l) => s + l.distanceMeters, 0),
      durationSeconds: dayLegs.reduce((s, l) => s + l.durationSeconds, 0),
    }
  })

  return {
    days: dayPlans,
    hotel,
    travelMode,
    totalDistanceMeters: dayPlans.reduce((s, d) => s + d.distanceMeters, 0),
    totalDurationSeconds: dayPlans.reduce((s, d) => s + d.durationSeconds, 0),
    warning: warnings.join(' ') || undefined,
  }
}
