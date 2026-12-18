import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject, type ReactNode } from 'react'
import { usePlaceAutocomplete } from '../hooks/usePlaceAutocomplete'
import { PLACE_FIELDS } from '../lib/places'
import { PinIcon, SearchIcon } from './icons'

interface Props {
  placeholder: string
  onSelect: (place: google.maps.places.Place) => void
  /** Place ids that are already chosen; shown with an "Added" tag. */
  addedIds?: Set<string>
  icon?: ReactNode
  autoFocus?: boolean
}

export function PlaceSearch({ placeholder, onSelect, addedIds, icon, autoFocus }: Props) {
  const [input, setInput] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [busy, setBusy] = useState(false)
  const [detailsError, setDetailsError] = useState<string | null>(null)
  const { ready, suggestions, error, endSession } = usePlaceAutocomplete(input)
  const listId = useId()
  const fieldRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const showList = open && suggestions.length > 0
  const dropdownStyle = useDropdownPosition(fieldRef, showList)

  async function choose(prediction: google.maps.places.PlacePrediction) {
    setBusy(true)
    setDetailsError(null)
    try {
      const place = prediction.toPlace()
      await place.fetchFields({ fields: PLACE_FIELDS })
      onSelect(place)
      setInput('')
      setOpen(false)
      // Keep the cursor in the box so the next place can be typed straight away.
      requestAnimationFrame(() => inputRef.current?.focus())
    } catch (err) {
      console.error(err)
      setDetailsError('Could not load this place. Please try again.')
    } finally {
      endSession()
      setBusy(false)
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!showList || busy) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => (a + 1) % suggestions.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => (a - 1 + suggestions.length) % suggestions.length)
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const pick = suggestions[active]
      if (pick) choose(pick)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div className="search">
      <div className={`search-field ${busy ? 'is-busy' : ''}`} ref={fieldRef}>
        <span className="search-icon">{icon ?? <SearchIcon />}</span>
        <input
          ref={inputRef}
          type="text"
          value={input}
          placeholder={ready ? placeholder : 'Loading Google Maps…'}
          disabled={!ready}
          readOnly={busy}
          autoFocus={autoFocus}
          role="combobox"
          aria-expanded={showList}
          aria-controls={listId}
          aria-autocomplete="list"
          onChange={(e) => {
            setInput(e.target.value)
            setOpen(true)
            setActive(0)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
          onKeyDown={onKeyDown}
        />
        {busy && <span className="spinner" aria-label="Loading" />}
      </div>

      {showList && (
        <ul className="search-results" id={listId} role="listbox" style={dropdownStyle}>
          {suggestions.map((s, i) => (
            <li
              key={s.placeId}
              role="option"
              aria-selected={i === active}
              className={i === active ? 'active' : ''}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault()
                choose(s)
              }}
            >
              <PinIcon size={16} className="result-icon" />
              <div className="result-text">
                <span className="result-main">{highlight(s.mainText ?? s.text)}</span>
                {s.secondaryText && <span className="result-secondary">{s.secondaryText.text}</span>}
              </div>
              {addedIds?.has(s.placeId) && <span className="tag">Added</span>}
            </li>
          ))}
          <li className="powered-by" aria-hidden="true">
            Powered by Google
          </li>
        </ul>
      )}
      {(error || detailsError) && <p className="field-error">{detailsError ?? error}</p>}
    </div>
  )
}

/** Bold the parts of the suggestion that matched the query. */
function highlight(text: google.maps.places.FormattableText) {
  const parts: ReactNode[] = []
  let cursor = 0
  text.matches.forEach((m, i) => {
    if (m.startOffset > cursor) parts.push(text.text.slice(cursor, m.startOffset))
    parts.push(<mark key={i}>{text.text.slice(m.startOffset, m.endOffset)}</mark>)
    cursor = m.endOffset
  })
  parts.push(text.text.slice(cursor))
  return parts
}

/**
 * The sidebar scrolls, which would clip an absolutely positioned dropdown.
 * Position it as `fixed` under the field instead, flipping above when there is no room below.
 */
function useDropdownPosition(anchor: RefObject<HTMLElement | null>, open: boolean): CSSProperties | undefined {
  const [style, setStyle] = useState<CSSProperties>()

  useLayoutEffect(() => {
    if (!open) return
    const update = () => {
      const el = anchor.current
      if (!el) return
      const r = el.getBoundingClientRect()
      const gap = 6
      const below = window.innerHeight - r.bottom - gap - 8
      const above = r.top - gap - 8
      const flip = below < 240 && above > below
      setStyle({
        position: 'fixed',
        left: r.left,
        width: r.width,
        maxHeight: Math.min(380, flip ? above : below),
        ...(flip ? { bottom: window.innerHeight - r.top + gap, top: 'auto' } : { top: r.bottom + gap }),
      })
    }
    update()
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [anchor, open])

  return open ? style : undefined
}
