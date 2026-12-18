import type { CSSProperties } from 'react'
import { formatDistance, formatDuration } from '../lib/geo'
import type { Leg, PlaceInfo, TravelMode } from '../types'
import { TravelModeIcon } from './icons'

const GMAPS_MODE: Record<TravelMode, string> = {
  WALKING: 'walking',
  BICYCLING: 'bicycling',
  DRIVING: 'driving',
  TRANSIT: 'transit',
}

interface Props {
  leg: Leg
  from: PlaceInfo
  to: PlaceInfo
  mode: TravelMode
  color: string
}

export function LegConnector({ leg, from, to, mode, color }: Props) {
  const directions = new URLSearchParams({
    api: '1',
    origin: from.name,
    origin_place_id: from.id,
    destination: to.name,
    destination_place_id: to.id,
    travelmode: GMAPS_MODE[mode],
  })
  const approx = leg.estimated ? '≈ ' : ''

  return (
    <div className="leg" style={{ '--day-color': color } as CSSProperties}>
      <span className="leg-line" />
      <span className="leg-info">
        <TravelModeIcon mode={mode} size={15} />
        <strong>
          {approx}
          {formatDuration(leg.durationSeconds)}
        </strong>
        <span className="leg-dot">·</span>
        {approx}
        {formatDistance(leg.distanceMeters)}
      </span>
      <a className="leg-link" href={`https://www.google.com/maps/dir/?${directions}`} target="_blank" rel="noreferrer">
        Directions
      </a>
    </div>
  )
}
