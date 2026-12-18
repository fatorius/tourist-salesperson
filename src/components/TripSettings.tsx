import type { PlaceInfo, TravelMode } from '../types'
import { BedIcon, CloseIcon, MinusIcon, PlusIcon, TravelModeIcon } from './icons'
import { PlaceSearch } from './PlaceSearch'

const MODES: { mode: TravelMode; label: string }[] = [
  { mode: 'WALKING', label: 'Walk' },
  { mode: 'BICYCLING', label: 'Bike' },
  { mode: 'TRANSIT', label: 'Transit' },
  { mode: 'DRIVING', label: 'Drive' },
]

interface Props {
  days: number
  maxDays: number
  onDaysChange: (days: number) => void
  travelMode: TravelMode
  onTravelModeChange: (mode: TravelMode) => void
  hotel: PlaceInfo | null
  onHotelSelect: (place: google.maps.places.Place) => void
  onHotelClear: () => void
}

export function TripSettings(props: Props) {
  const { days, maxDays, onDaysChange, travelMode, onTravelModeChange, hotel, onHotelSelect, onHotelClear } = props

  return (
    <div className="settings">
      <div className="setting-row">
        <div>
          <div className="setting-label">Days</div>
          <div className="setting-hint">Split the visits across days</div>
        </div>
        <div className="stepper">
          <button onClick={() => onDaysChange(days - 1)} disabled={days <= 1} aria-label="Fewer days">
            <MinusIcon size={16} />
          </button>
          <span aria-live="polite">{days}</span>
          <button onClick={() => onDaysChange(days + 1)} disabled={days >= maxDays} aria-label="More days">
            <PlusIcon size={16} />
          </button>
        </div>
      </div>

      <div className="setting-block">
        <div className="setting-label">Getting around</div>
        <div className="segmented" role="radiogroup" aria-label="Travel mode">
          {MODES.map(({ mode, label }) => (
            <button
              key={mode}
              role="radio"
              aria-checked={travelMode === mode}
              className={travelMode === mode ? 'selected' : ''}
              onClick={() => onTravelModeChange(mode)}
            >
              <TravelModeIcon mode={mode} size={16} />
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="setting-block">
        <div className="setting-label">
          Where you're staying <span className="optional">optional</span>
        </div>
        {hotel ? (
          <div className="hotel-chip">
            <span className="hotel-chip-icon">
              <BedIcon size={16} />
            </span>
            <span className="hotel-chip-text">
              <strong>{hotel.name}</strong>
              <small>{hotel.address}</small>
            </span>
            <button className="icon-btn" onClick={onHotelClear} aria-label="Remove accommodation">
              <CloseIcon size={16} />
            </button>
          </div>
        ) : (
          <>
            <PlaceSearch placeholder="Hotel, Airbnb or host address" icon={<BedIcon />} onSelect={onHotelSelect} />
            <p className="setting-hint">Each day will start and end here.</p>
          </>
        )}
      </div>
    </div>
  )
}
