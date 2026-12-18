import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps'
import { useCallback, useEffect, useRef, useState } from 'react'

const MIN_CHARS = 2
const DEBOUNCE_MS = 200

/** Place suggestions for `input`, biased to the current map viewport (Places API (New)). */
export function usePlaceAutocomplete(input: string) {
  const places = useMapsLibrary('places')
  const map = useMap('main')
  const [suggestions, setSuggestions] = useState<google.maps.places.PlacePrediction[]>([])
  const [error, setError] = useState<string | null>(null)
  const tokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null)
  const query = input.trim()

  useEffect(() => {
    if (!places || query.length < MIN_CHARS) return
    let cancelled = false
    const timer = setTimeout(async () => {
      tokenRef.current ??= new places.AutocompleteSessionToken()
      try {
        const { suggestions } = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: query,
          sessionToken: tokenRef.current,
          locationBias: map?.getBounds() ?? undefined,
        })
        if (cancelled) return
        setSuggestions(suggestions.flatMap((s) => (s.placePrediction ? [s.placePrediction] : [])))
        setError(null)
      } catch (err) {
        if (cancelled) return
        console.error(err)
        setSuggestions([])
        setError('Search is unavailable. Check that Places API (New) is enabled for your key.')
      }
    }, DEBOUNCE_MS)
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [places, map, query])

  /** Call after a place is picked: a session ends with one details request. */
  const endSession = useCallback(() => {
    tokenRef.current = null
    setSuggestions([])
  }, [])

  return {
    ready: Boolean(places),
    suggestions: query.length >= MIN_CHARS ? suggestions : [],
    error,
    endSession,
  }
}
