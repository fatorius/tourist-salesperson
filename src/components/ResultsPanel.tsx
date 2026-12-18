import { Fragment, type CSSProperties } from 'react'
import { dayColor } from '../config'
import { formatDistance, formatDuration } from '../lib/geo'
import type { PlaceInfo, TripResult } from '../types'
import { BedIcon, TravelModeIcon, WarningIcon } from './icons'
import { LegConnector } from './LegConnector'
import { PlaceCard } from './PlaceCard'

interface Props {
  result: TripResult
  activeDay: number | null
  onActiveDayChange: (day: number | null) => void
  focusedId: string | null
  onFocus: (id: string) => void
}

export function ResultsPanel({ result, activeDay, onActiveDayChange, focusedId, onFocus }: Props) {
  const { days, hotel, travelMode } = result
  const placeCount = days.reduce((n, d) => n + d.stops.length, 0)
  const visibleDays = days.map((day, index) => ({ day, index })).filter(({ index }) => activeDay === null || activeDay === index)

  return (
    <div className="results">
      <div className="summary">
        <div className="summary-stat">
          <span className="summary-value">{placeCount}</span>
          <span className="summary-label">places</span>
        </div>
        <div className="summary-stat">
          <span className="summary-value">{formatDistance(result.totalDistanceMeters)}</span>
          <span className="summary-label">total distance</span>
        </div>
        <div className="summary-stat">
          <span className="summary-value">
            <TravelModeIcon mode={travelMode} size={16} /> {formatDuration(result.totalDurationSeconds)}
          </span>
          <span className="summary-label">on the move</span>
        </div>
      </div>

      {result.warning && (
        <p className="notice">
          <WarningIcon size={16} /> {result.warning}
        </p>
      )}

      {days.length > 1 && (
        <div className="day-tabs" role="tablist">
          <button role="tab" aria-selected={activeDay === null} className={activeDay === null ? 'selected' : ''} onClick={() => onActiveDayChange(null)}>
            All days
          </button>
          {days.map((_, d) => (
            <button
              key={d}
              role="tab"
              aria-selected={activeDay === d}
              className={activeDay === d ? 'selected' : ''}
              style={{ '--day-color': dayColor(d) } as CSSProperties}
              onClick={() => onActiveDayChange(d)}
            >
              <span className="day-swatch" /> Day {d + 1}
            </button>
          ))}
        </div>
      )}

      {visibleDays.map(({ day, index }) => {
        const color = dayColor(index)
        // With a hotel: legs[0] = hotel → stop 1, legs[i] = stop i → stop i+1, last leg = last stop → hotel.
        // Without:      legs[i] = stop i+1 → stop i+2.
        const legBefore = (i: number) => (hotel ? day.legs[i] : day.legs[i - 1])
        const prevPlace = (i: number): PlaceInfo => (i === 0 ? hotel! : day.stops[i - 1])

        return (
          <section key={index} className="day" style={{ '--day-color': color } as CSSProperties}>
            <header className="day-header">
              <h2>
                <span className="day-swatch" />
                {days.length > 1 ? `Day ${index + 1}` : 'Your route'}
              </h2>
              <span className="day-meta">
                {day.stops.length} {day.stops.length === 1 ? 'stop' : 'stops'} · {formatDistance(day.distanceMeters)} ·{' '}
                {formatDuration(day.durationSeconds)}
              </span>
            </header>

            {hotel && <HotelStop hotel={hotel} label="Start" />}

            {day.stops.map((stop, i) => {
              const leg = legBefore(i)
              return (
                <Fragment key={stop.id}>
                  {leg && <LegConnector leg={leg} from={prevPlace(i)} to={stop} mode={travelMode} color={color} />}
                  <PlaceCard place={stop} number={i + 1} color={color} focused={focusedId === stop.id} onFocus={() => onFocus(stop.id)} />
                </Fragment>
              )
            })}

            {hotel && day.stops.length > 0 && (
              <>
                <LegConnector leg={day.legs[day.legs.length - 1]} from={day.stops[day.stops.length - 1]} to={hotel} mode={travelMode} color={color} />
                <HotelStop hotel={hotel} label="Back to" />
              </>
            )}
          </section>
        )
      })}
    </div>
  )
}

function HotelStop({ hotel, label }: { hotel: PlaceInfo; label: string }) {
  return (
    <div className="hotel-stop">
      <span className="hotel-stop-icon">
        <BedIcon size={16} />
      </span>
      <span>
        <small>{label}</small>
        <strong>{hotel.name}</strong>
      </span>
    </div>
  )
}
