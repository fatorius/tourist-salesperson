import type { PlaceInfo } from '../types'
import { CloseIcon, StarIcon } from './icons'
import { PlaceImage } from './PlaceThumb'

interface Props {
  places: PlaceInfo[]
  onRemove: (id: string) => void
  onFocus: (id: string) => void
}

export function PlaceList({ places, onRemove, onFocus }: Props) {
  if (!places.length) {
    return (
      <div className="empty-state">
        <p className="empty-title">No places yet</p>
        <p>
          Search for a <strong>city</strong> to move the map there, then add the museums, viewpoints and cafés you want
          to see. We'll work out the shortest order to visit them.
        </p>
      </div>
    )
  }

  return (
    <ul className="place-list">
      {places.map((p) => (
        <li key={p.id} className="place-row">
          <button className="place-row-main" onClick={() => onFocus(p.id)} title="Show on map">
            <PlaceImage place={p} className="thumb" streetViewSize="160x160" />
            <span className="place-row-text">
              <span className="place-row-name">{p.name}</span>
              <span className="place-row-meta">
                {p.category}
                {p.rating !== undefined && (
                  <span className="rating-inline">
                    <StarIcon size={11} /> {p.rating.toFixed(1)}
                  </span>
                )}
              </span>
            </span>
          </button>
          <button className="icon-btn" onClick={() => onRemove(p.id)} aria-label={`Remove ${p.name}`}>
            <CloseIcon size={16} />
          </button>
        </li>
      ))}
    </ul>
  )
}
