import { useState } from 'react'
import { streetViewUrl } from '../lib/places'
import type { PlaceInfo } from '../types'
import { PinIcon } from './icons'

interface Props {
  place: PlaceInfo
  className?: string
  streetViewSize?: string
  showCredits?: boolean
}

/** Place photo → Street View fallback → plain placeholder. */
export function PlaceImage({ place, className = '', streetViewSize, showCredits }: Props) {
  const sources = [
    place.photoUrl && { src: place.photoUrl, kind: 'photo' as const },
    { src: streetViewUrl(place.location, streetViewSize), kind: 'streetview' as const },
  ].filter(Boolean) as { src: string; kind: 'photo' | 'streetview' }[]
  const [index, setIndex] = useState(0)
  const current = sources[index]

  return (
    <div className={`place-image ${className}`}>
      {current ? (
        <img
          src={current.src}
          alt={place.name}
          loading="lazy"
          onError={() => setIndex((i) => i + 1)}
        />
      ) : (
        <div className="img-placeholder">
          <PinIcon size={26} />
        </div>
      )}
      {showCredits && current?.kind === 'streetview' && <span className="img-credit">Street View</span>}
      {showCredits && current?.kind === 'photo' && place.photoAttribution && (
        <a className="img-credit" href={place.photoAttribution.uri} target="_blank" rel="noreferrer">
          Photo: {place.photoAttribution.name}
        </a>
      )}
    </div>
  )
}
