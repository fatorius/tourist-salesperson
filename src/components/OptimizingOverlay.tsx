import type { PlanningStep } from '../types'

const STEPS: { id: PlanningStep; label: string }[] = [
  { id: 'matrix', label: 'Measuring travel times between places' },
  { id: 'solve', label: 'Searching for the shortest order' },
  { id: 'routes', label: 'Tracing the streets' },
]

// Scattered "places" for the animation; the path visits them in a tidy order.
const DOTS = [
  [40, 150],
  [92, 62],
  [178, 44],
  [252, 96],
  [226, 178],
  [140, 196],
  [118, 128],
]
const PATH = `M ${DOTS.map(([x, y]) => `${x} ${y}`).join(' L ')}`

export function OptimizingOverlay({ step }: { step: PlanningStep }) {
  const current = STEPS.findIndex((s) => s.id === step)
  return (
    <div className="overlay" role="status" aria-live="polite">
      <div className="overlay-card">
        <svg className="tsp-anim" viewBox="0 0 292 240" aria-hidden="true">
          {/* Every candidate edge flickers in the background: the search space. */}
          {DOTS.flatMap(([x1, y1], i) =>
            DOTS.slice(i + 1).map(([x2, y2], j) => (
              <line
                key={`${i}-${j}`}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                className="tsp-edge"
                style={{ animationDelay: `${((i * 7 + j * 3) % 10) * 0.12}s` }}
              />
            )),
          )}
          <path d={PATH} className="tsp-path" pathLength={1} />
          {DOTS.map(([x, y], i) => (
            <g key={i} className="tsp-dot" style={{ animationDelay: `${i * 0.28}s` }}>
              <circle cx={x} cy={y} r={11} className="tsp-dot-halo" />
              <circle cx={x} cy={y} r={6} className="tsp-dot-core" />
            </g>
          ))}
        </svg>
        <h2>Optimizing your route</h2>
        <ol className="steps">
          {STEPS.map((s, i) => (
            <li key={s.id} className={i < current ? 'done' : i === current ? 'current' : ''}>
              <span className="step-marker" />
              {s.label}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}
