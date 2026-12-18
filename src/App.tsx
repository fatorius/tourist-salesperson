import { APIProvider, useMap } from '@vis.gl/react-google-maps'
import { useEffect, useMemo, useState } from 'react'
import { ArrowLeftIcon, RouteIcon, WarningIcon } from './components/icons'
import { OptimizingOverlay } from './components/OptimizingOverlay'
import { PlaceList } from './components/PlaceList'
import { PlaceSearch } from './components/PlaceSearch'
import { ResultsPanel } from './components/ResultsPanel'
import { TripMap, type MapFocus } from './components/TripMap'
import { TripSettings } from './components/TripSettings'
import { GOOGLE_MAPS_API_KEY } from './config'
import { isArea, toPlaceInfo } from './lib/places'
import { planTrip } from './lib/planTrip'
import type { PlaceInfo, PlanningStep, TravelMode, TripResult } from './types'

declare global {
  interface Window {
    gm_authFailure?: () => void
  }
}

/** Keep the loader on screen long enough to be read, even when solving is instant. */
const MIN_LOADING_MS = 1600
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export default function App() {
  const [authFailed, setAuthFailed] = useState(false)

  useEffect(() => {
    window.gm_authFailure = () => setAuthFailed(true)
    return () => {
      delete window.gm_authFailure
    }
  }, [])

  if (!GOOGLE_MAPS_API_KEY) return <SetupScreen />

  return (
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={['places', 'routes', 'marker']}>
      {authFailed && (
        <div className="auth-banner">
          <WarningIcon size={16} /> Google Maps rejected the API key. Check that it is valid, that billing is enabled and that
          this URL is allowed by its restrictions.
        </div>
      )}
      <Planner />
    </APIProvider>
  )
}

function Planner() {
  const map = useMap('main')
  const [places, setPlaces] = useState<PlaceInfo[]>([])
  const [hotel, setHotel] = useState<PlaceInfo | null>(null)
  const [days, setDays] = useState(1)
  const [travelMode, setTravelMode] = useState<TravelMode>('WALKING')

  const [result, setResult] = useState<TripResult | null>(null)
  const [showResult, setShowResult] = useState(false)
  const [step, setStep] = useState<PlanningStep | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [activeDay, setActiveDay] = useState<number | null>(null)
  const [focus, setFocus] = useState<MapFocus | null>(null)

  const addedIds = useMemo(() => new Set(places.map((p) => p.id)), [places])
  const maxDays = Math.max(1, Math.min(14, places.length))
  const effectiveDays = Math.min(days, maxDays)
  const canOptimize = places.length >= 2 || (hotel !== null && places.length >= 1)

  /** Any change to the inputs makes a previous result stale. */
  function invalidate() {
    setResult(null)
    setShowResult(false)
    setActiveDay(null)
    setError(null)
  }

  function addPlace(place: google.maps.places.Place) {
    if (isArea(place)) {
      // A city or region: move the map there so later searches are biased to it.
      if (place.viewport) map?.fitBounds(place.viewport)
      else if (place.location) map?.panTo(place.location)
      return
    }
    const info = toPlaceInfo(place)
    if (addedIds.has(info.id)) {
      focusPlace(info.id)
      return
    }
    invalidate()
    setPlaces((ps) => [...ps, info])
  }

  function removePlace(id: string) {
    invalidate()
    setPlaces((ps) => ps.filter((p) => p.id !== id))
  }

  function focusPlace(id: string) {
    const target = [...places, ...(hotel ? [hotel] : [])].find((p) => p.id === id)
    if (target) setFocus({ id, location: target.location, nonce: Date.now() })
  }

  function onMarkerClick(id: string) {
    focusPlace(id)
    if (!showResult || !result) return
    const day = result.days.findIndex((d) => d.stops.some((s) => s.id === id))
    if (activeDay !== null && day !== activeDay) setActiveDay(day)
    requestAnimationFrame(() =>
      document.getElementById(`card-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
    )
  }

  async function optimize() {
    setError(null)
    setStep('matrix')
    try {
      const [trip] = await Promise.all([
        planTrip({ places, hotel, days: effectiveDays, travelMode, onStep: setStep }),
        sleep(MIN_LOADING_MS),
      ])
      setResult(trip)
      setActiveDay(null)
      setShowResult(true)
    } catch (err) {
      console.error(err)
      setError('Something went wrong while planning the route. Please try again.')
    } finally {
      setStep(null)
    }
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <header className="brand">
          <div>
            <h1>Tourist Salesperson</h1>
            <p>Pick the sights. We'll find the shortest way between them.</p>
          </div>
        </header>

        {showResult && result ? (
          <>
            <div className="sidebar-scroll" key="results">
              <button className="back-btn" onClick={() => setShowResult(false)}>
                <ArrowLeftIcon size={16} /> Edit trip
              </button>
              <ResultsPanel
                result={result}
                activeDay={activeDay}
                onActiveDayChange={setActiveDay}
                focusedId={focus?.id ?? null}
                onFocus={focusPlace}
              />
            </div>
          </>
        ) : (
          <>
            <div className="sidebar-scroll" key="plan">
              <section className="panel">
                <PlaceSearch
                  placeholder="Search a city or a place to visit"
                  onSelect={addPlace}
                  addedIds={addedIds}
                  autoFocus
                />
              </section>

              <section className="panel">
                <div className="panel-title">
                  <h2>Places to visit</h2>
                  {places.length > 0 && <span className="count">{places.length}</span>}
                </div>
                <PlaceList places={places} onRemove={removePlace} onFocus={focusPlace} />
              </section>

              <section className="panel">
                <div className="panel-title">
                  <h2>Trip settings</h2>
                </div>
                <TripSettings
                  days={effectiveDays}
                  maxDays={maxDays}
                  onDaysChange={(d) => {
                    invalidate()
                    setDays(d)
                  }}
                  travelMode={travelMode}
                  onTravelModeChange={(m) => {
                    invalidate()
                    setTravelMode(m)
                  }}
                  hotel={hotel}
                  onHotelSelect={(p) => {
                    invalidate()
                    setHotel(toPlaceInfo(p))
                  }}
                  onHotelClear={() => {
                    invalidate()
                    setHotel(null)
                  }}
                />
              </section>
            </div>

            <footer className="sidebar-footer">
              {error && <p className="field-error">{error}</p>}
              <div className="footer-actions">
                {result && (
                  <button className="secondary-btn" onClick={() => setShowResult(true)}>
                    Itinerary
                  </button>
                )}
                <button className="primary-btn" disabled={!canOptimize || step !== null} onClick={optimize}>
                  Find the best route
                </button>
              </div>
              {!canOptimize && <p className="footer-hint">Add at least two places to plan a route.</p>}
            </footer>
          </>
        )}
      </aside>

      <main className="map-wrap">
        <TripMap
          places={places}
          hotel={hotel}
          result={showResult ? result : null}
          activeDay={activeDay}
          focus={focus}
          onMarkerClick={onMarkerClick}
        />
        {step && <OptimizingOverlay step={step} />}
      </main>
    </div>
  )
}

function SetupScreen() {
  return (
    <div className="setup">
      <div className="setup-card">
        <span className="brand-mark">
          <RouteIcon size={22} />
        </span>
        <h1>Add your Google Maps API key</h1>
        <p>
          Create a <code>.env.local</code> file in the project root (see <code>.env.example</code>):
        </p>
        <pre>VITE_GOOGLE_MAPS_API_KEY=your-key-here</pre>
        <p>The key needs these APIs enabled in Google Cloud:</p>
        <ul>
          <li>Maps JavaScript API</li>
          <li>Places API (New)</li>
          <li>Routes API</li>
          <li>Street View Static API</li>
        </ul>
        <p>Then restart <code>npm run dev</code>.</p>
      </div>
    </div>
  )
}
