import type { CSSProperties } from 'react'
import { todaysHours } from '../lib/places'
import type { PlaceInfo } from '../types'
import { ClockIcon, ExternalIcon, StarIcon } from './icons'
import { PlaceImage } from './PlaceThumb'

interface Props {
  place: PlaceInfo
  number: number
  color: string
  focused: boolean
  onFocus: () => void
}

export function PlaceCard({ place, number, color, focused, onFocus }: Props) {
  const hours = todaysHours(place.openingHours)

  return (
    <article
      id={`card-${place.id}`}
      className={`place-card ${focused ? 'is-focused' : ''}`}
      style={{ '--day-color': color } as CSSProperties}
      onClick={onFocus}
    >
      <div className="place-card-media">
        <PlaceImage place={place} streetViewSize="640x360" showCredits />
        <span className="stop-badge">{number}</span>
      </div>
      <div className="place-card-body">
        <h3>{place.name}</h3>
        <div className="place-card-meta">
          {place.category && <span>{place.category}</span>}
          {place.rating !== undefined && (
            <span className="rating">
              <StarIcon size={13} />
              {place.rating.toFixed(1)}
              {place.ratingCount !== undefined && <small>({place.ratingCount.toLocaleString()})</small>}
            </span>
          )}
        </div>
        {place.summary && <p className="place-card-summary">{place.summary}</p>}
        {hours && (
          <p className="place-card-hours">
            <ClockIcon size={14} /> {hours}
          </p>
        )}
        {place.address && <p className="place-card-address">{place.address}</p>}
        <div className="place-card-links" onClick={(e) => e.stopPropagation()}>
          {place.mapsUrl && (
            <a href={place.mapsUrl} target="_blank" rel="noreferrer">
              Google Maps <ExternalIcon size={13} />
            </a>
          )}
          {place.website && (
            <a href={place.website} target="_blank" rel="noreferrer">
              Website <ExternalIcon size={13} />
            </a>
          )}
        </div>
      </div>
    </article>
  )
}
