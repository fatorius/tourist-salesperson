/**
 * Travelling-salesperson solver for trip planning.
 *
 * - Small instances (≤ EXACT_LIMIT nodes) are solved exactly with Held–Karp dynamic programming.
 * - Larger ones use multi-start nearest neighbour, improved with 2-opt and Or-opt local search.
 * - Multi-day trips use "route first, cluster second": one big tour is cut into balanced
 *   consecutive chunks (one per day), then every day is re-optimised on its own.
 */

export interface SolveInput {
  /** Square distance matrix between all points (may be asymmetric). */
  matrix: number[][]
  /** Index of the hotel in the matrix, or null when there is none. */
  hotel: number | null
  /** Number of days to split the visits into. */
  days: number
}

/** For each day, the ordered matrix indices of the places to visit (hotel excluded). */
export type SolveOutput = number[][]

type Matrix = number[][]

const EXACT_LIMIT = 13
const MAX_STARTS = 24
const EPS = 1e-9
const UNREACHABLE = 1e9

export function solveTrip({ matrix, hotel, days }: SolveInput): SolveOutput {
  const m = symmetrize(matrix)
  const places = matrix.map((_, i) => i).filter((i) => i !== hotel)
  if (places.length === 0) return []

  const k = Math.max(1, Math.min(Math.floor(days), places.length))
  if (k === 1) return [orderDay(m, places, hotel)]

  // Route first: a single tour through every place (and the hotel, if any)...
  const giant = hotel === null ? closedTour(m, places) : closedTour(m, [hotel, ...places]).slice(1)
  // ...cluster second: cut it into k balanced chunks, then polish each day.
  return splitIntoDays(m, giant, k, hotel).map((day) => orderDay(m, day, hotel))
}

/** Best order for a single day: a loop from/to the hotel, or a free open path. */
function orderDay(m: Matrix, nodes: number[], hotel: number | null): number[] {
  if (hotel === null) return openPath(m, nodes)
  return closedTour(m, [hotel, ...nodes]).slice(1)
}

/** Shortest cycle through `nodes`, returned starting at nodes[0]. */
function closedTour(m: Matrix, nodes: number[]): number[] {
  if (nodes.length <= 3) return [...nodes]
  const local = nodes.map((a) => nodes.map((b) => m[a][b]))
  return solveLocal(local).map((i) => nodes[i])
}

/** Shortest path visiting every node once, with free start and end. */
function openPath(m: Matrix, nodes: number[]): number[] {
  if (nodes.length <= 2) return [...nodes]
  // Add a dummy node at distance 0 from everything; the cycle through it is the best open path.
  const q = nodes.length
  const local = nodes.map((a) => [...nodes.map((b) => m[a][b]), 0])
  local.push(new Array(q + 1).fill(0))
  const tour = solveLocal(local)
  const d = tour.indexOf(q)
  return [...tour.slice(d + 1), ...tour.slice(0, d)].map((i) => nodes[i])
}

/** Solve a cycle over a local matrix; returns a permutation starting with 0. */
function solveLocal(L: Matrix): number[] {
  if (L.length <= EXACT_LIMIT) return heldKarp(L)

  const q = L.length
  const starts = q <= MAX_STARTS ? [...Array(q).keys()] : [...Array(MAX_STARTS).keys()].map((i) => Math.floor((i * q) / MAX_STARTS))

  let best: number[] = []
  let bestCost = Infinity
  for (const s of starts) {
    const tour = nearestNeighbour(L, s)
    improve(L, tour)
    const c = tourCost(L, tour)
    if (c < bestCost - EPS) {
      bestCost = c
      best = tour
    }
  }
  const z = best.indexOf(0)
  return [...best.slice(z), ...best.slice(0, z)]
}

function heldKarp(L: Matrix): number[] {
  const q = L.length
  const n = q - 1 // node 0 is the fixed start; nodes 1..q-1 map to bits 0..n-1
  const full = (1 << n) - 1
  const dp = new Float64Array((full + 1) * n).fill(Infinity)
  const parent = new Int8Array((full + 1) * n).fill(-1)

  for (let j = 0; j < n; j++) dp[(1 << j) * n + j] = L[0][j + 1]

  for (let mask = 1; mask <= full; mask++) {
    for (let j = 0; j < n; j++) {
      if (!(mask & (1 << j))) continue
      const cur = dp[mask * n + j]
      if (cur === Infinity) continue
      for (let k = 0; k < n; k++) {
        if (mask & (1 << k)) continue
        const next = mask | (1 << k)
        const v = cur + L[j + 1][k + 1]
        if (v < dp[next * n + k]) {
          dp[next * n + k] = v
          parent[next * n + k] = j
        }
      }
    }
  }

  let best = Infinity
  let last = 0
  for (let j = 0; j < n; j++) {
    const v = dp[full * n + j] + L[j + 1][0]
    if (v < best) {
      best = v
      last = j
    }
  }

  const order: number[] = []
  let mask = full
  let j = last
  while (j !== -1) {
    order.push(j + 1)
    const p = parent[mask * n + j]
    mask &= ~(1 << j)
    j = p
  }
  return [0, ...order.reverse()]
}

function nearestNeighbour(L: Matrix, start: number): number[] {
  const q = L.length
  const visited = new Uint8Array(q)
  const tour = [start]
  visited[start] = 1
  for (let step = 1; step < q; step++) {
    const cur = tour[tour.length - 1]
    let next = -1
    for (let j = 0; j < q; j++) {
      if (!visited[j] && (next === -1 || L[cur][j] < L[cur][next])) next = j
    }
    tour.push(next)
    visited[next] = 1
  }
  return tour
}

function improve(L: Matrix, tour: number[]) {
  do twoOpt(L, tour)
  while (orOpt(L, tour))
}

function twoOpt(L: Matrix, t: number[]) {
  const q = t.length
  let improved = true
  while (improved) {
    improved = false
    for (let i = 0; i < q - 2; i++) {
      for (let j = i + 2; j < q; j++) {
        const a = t[i]
        const b = t[i + 1]
        const c = t[j]
        const d = t[(j + 1) % q]
        if (a === d) continue
        if (L[a][c] + L[b][d] < L[a][b] + L[c][d] - EPS) {
          reverse(t, i + 1, j)
          improved = true
        }
      }
    }
  }
}

/** Move a run of 1–3 consecutive stops elsewhere in the tour (possibly reversed). Returns true on the first improving move. */
function orOpt(L: Matrix, t: number[]): boolean {
  const q = t.length
  for (let len = 1; len <= 3 && len <= q - 3; len++) {
    for (let i = 0; i + len <= q; i++) {
      const prev = t[(i - 1 + q) % q]
      const first = t[i]
      const last = t[i + len - 1]
      const next = t[(i + len) % q]
      const gain = L[prev][first] + L[last][next] - L[prev][next]
      if (gain <= EPS) continue

      for (let j = 0; j < q; j++) {
        // Skip edges that touch the segment being moved.
        if ((j - (i - 1) + q) % q <= len) continue
        const x = t[j]
        const y = t[(j + 1) % q]
        const fwd = L[x][first] + L[last][y] - L[x][y]
        const rev = L[x][last] + L[first][y] - L[x][y]
        if (Math.min(fwd, rev) < gain - EPS) {
          const seg = t.splice(i, len)
          if (rev < fwd) seg.reverse()
          t.splice(t.indexOf(x) + 1, 0, ...seg)
          return true
        }
      }
    }
  }
  return false
}

/**
 * Cut a cyclic sequence of places into k consecutive chunks of (nearly) equal size,
 * trying every rotation, minimising total travel (including trips to/from the hotel).
 */
function splitIntoDays(m: Matrix, seq: number[], k: number, hotel: number | null): number[][] {
  const p = seq.length
  const sizes = [...new Set([Math.floor(p / k), Math.ceil(p / k)])].filter((s) => s > 0)

  let best: number[][] = []
  let bestCost = Infinity

  for (let r = 0; r < p; r++) {
    const s = [...seq.slice(r), ...seq.slice(0, r)]
    const prefix = [0]
    for (let x = 1; x < p; x++) prefix.push(prefix[x - 1] + m[s[x - 1]][s[x]])

    const chunkCost = (i: number, j: number) =>
      prefix[j - 1] - prefix[i] + (hotel === null ? 0 : m[hotel][s[i]] + m[s[j - 1]][hotel])

    // dp[d][j]: cheapest way to cover the first j places with d days.
    const dp = Array.from({ length: k + 1 }, () => new Array<number>(p + 1).fill(Infinity))
    const from = Array.from({ length: k + 1 }, () => new Array<number>(p + 1).fill(-1))
    dp[0][0] = 0
    for (let d = 1; d <= k; d++) {
      for (let j = 1; j <= p; j++) {
        for (const size of sizes) {
          const i = j - size
          if (i < 0 || dp[d - 1][i] === Infinity) continue
          const v = dp[d - 1][i] + chunkCost(i, j)
          if (v < dp[d][j]) {
            dp[d][j] = v
            from[d][j] = i
          }
        }
      }
    }

    if (dp[k][p] < bestCost - EPS) {
      bestCost = dp[k][p]
      const chunks: number[][] = []
      let j = p
      for (let d = k; d > 0; d--) {
        const i = from[d][j]
        chunks.unshift(s.slice(i, j))
        j = i
      }
      best = chunks
    }
  }
  return best
}

function symmetrize(matrix: Matrix): Matrix {
  return matrix.map((row, i) =>
    row.map((v, j) => {
      const a = Number.isFinite(v) ? v : UNREACHABLE
      const b = Number.isFinite(matrix[j][i]) ? matrix[j][i] : UNREACHABLE
      return (a + b) / 2
    }),
  )
}

function tourCost(L: Matrix, t: number[]): number {
  let c = 0
  for (let i = 0; i < t.length; i++) c += L[t[i]][t[(i + 1) % t.length]]
  return c
}

function reverse(t: number[], i: number, j: number) {
  while (i < j) {
    ;[t[i], t[j]] = [t[j], t[i]]
    i++
    j--
  }
}
