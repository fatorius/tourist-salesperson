import { AdvancedMarker, Map, useMap } from '@vis.gl/react-google-maps'
import { useEffect, useMemo, type CSSProperties } from 'react'
import { DEFAULT_CENTER, DEFAULT_ZOOM, GOOGLE_MAP_ID, dayColor } from '../config'
import type { LatLng, PlaceInfo, TripResult } from '../types'
import { BedIcon } from './icons'
import { RouteLine } from './RouteLine'

export interface MapFocus {
  id: string
  location: LatLng
  /** Bumped on every request so focusing the same place twice still pans. */
  nonce: number
}

interface Props {
  places: PlaceInfo[]
  hotel: PlaceInfo | null
  result: TripResult | null
  activeDay: number | null
  focus: MapFocus | null
  onMarkerClick: (id: string) => void
}

interface MarkerSpec {
  place: PlaceInfo
  label: string
  color: string
  dimmed: boolean
}

export function TripMap({ places, hotel, result, activeDay, focus, onMarkerClick }: Props) {
  const markers = useMemo<MarkerSpec[]>(() => {
    if (!result) return places.map((place) => ({ place, label: '', color: '#334155', dimmed: false }))
    return result.days.flatMap((day, d) =>
      day.stops.map((place, i) => ({
        place,
        label: String(i + 1),
        color: dayColor(d),
        dimmed: activeDay !== null && activeDay !== d,
      })),
    )
  }, [places, result, activeDay])

  const dayPaths = useMemo(
    () => result?.days.map((day) => day.legs.flatMap((leg) => leg.path)) ?? [],
    [result],
  )

  return (
    <Map
      id="main"
      mapId={GOOGLE_MAP_ID}
      defaultCenter={DEFAULT_CENTER}
      defaultZoom={DEFAULT_ZOOM}
      gestureHandling="greedy"
      clickableIcons={false}
      mapTypeControl={false}
      streetViewControl={false}
      fullscreenControl={false}
      className="map"
    >
      {dayPaths.map((path, d) => (
        <RouteLine key={d} path={path} color={dayColor(d)} delay={d * 250} dimmed={activeDay !== null && activeDay !== d} />
      ))}

      {markers.map(({ place, label, color, dimmed }) => (
        <AdvancedMarker
          key={place.id}
          position={place.location}
          title={place.name}
          zIndex={focus?.id === place.id ? 1000 : dimmed ? 1 : 10}
          onClick={() => onMarkerClick(place.id)}
        >
          <div
            className={`marker ${label ? '' : 'marker-dot'} ${dimmed ? 'is-dimmed' : ''} ${focus?.id === place.id ? 'is-focused' : ''}`}
            style={{ '--marker-color': color } as CSSProperties}
          >
            {label}
          </div>
        </AdvancedMarker>
      ))}

      {hotel && (
        <AdvancedMarker position={hotel.location} title={hotel.name} zIndex={500}>
          <div className="marker marker-hotel">
            <BedIcon size={16} />
          </div>
        </AdvancedMarker>
      )}

      <CameraController places={places} hotel={hotel} result={result} activeDay={activeDay} focus={focus} dayPaths={dayPaths} />
    </Map>
  )
}

function CameraController({
  places,
  hotel,
  result,
  activeDay,
  focus,
  dayPaths,
}: Omit<Props, 'onMarkerClick'> & { dayPaths: LatLng[][] }) {
  const map = useMap('main')

  // Frame everything that matters whenever the trip or the selected day changes.
  useEffect(() => {
    if (!map) return
    const points: LatLng[] = []
    if (result) {
      result.days.forEach((day, d) => {
        if (activeDay !== null && activeDay !== d) return
        points.push(...day.stops.map((s) => s.location), ...dayPaths[d])
      })
    } else {
      points.push(...places.map((p) => p.location))
    }
    if (hotel) points.push(hotel.location)
    if (!points.length) return

    if (points.length === 1) {
      map.panTo(points[0])
      if ((map.getZoom() ?? 0) < 14) map.setZoom(15)
      return
    }
    const bounds = new google.maps.LatLngBounds()
    points.forEach((p) => bounds.extend(p))
    map.fitBounds(bounds, { top: 60, bottom: 60, left: 60, right: 60 })
  }, [map, places, hotel, result, activeDay, dayPaths])

  useEffect(() => {
    if (!map || !focus) return
    map.panTo(focus.location)
    if ((map.getZoom() ?? 0) < 15) map.setZoom(15)
  }, [map, focus])

  return null
}
