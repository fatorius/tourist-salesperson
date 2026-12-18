import { useMap } from '@vis.gl/react-google-maps'
import { useEffect, useRef } from 'react'
import { haversineMeters } from '../lib/geo'
import type { LatLng } from '../types'

interface Props {
  path: LatLng[]
  color: string
  dimmed?: boolean
  /** ms to wait before the line starts drawing itself. */
  delay?: number
}

/** A route polyline with direction arrows that "draws" itself along its length. */
export function RouteLine({ path, color, dimmed = false, delay = 0 }: Props) {
  const map = useMap('main')
  const lines = useRef<{ casing: google.maps.Polyline; line: google.maps.Polyline } | null>(null)

  useEffect(() => {
    if (!map || path.length < 2) return
    const casing = new google.maps.Polyline({ map, strokeColor: '#ffffff', strokeWeight: 8, strokeOpacity: 0.95, zIndex: 1, clickable: false })
    const line = new google.maps.Polyline({
      map,
      strokeColor: color,
      strokeWeight: 4.5,
      zIndex: 2,
      clickable: false,
      icons: [
        {
          icon: { path: google.maps.SymbolPath.FORWARD_OPEN_ARROW, scale: 2.2, strokeWeight: 2.2, strokeColor: color },
          offset: '50px',
          repeat: '110px',
        },
      ],
    })
    lines.current = { casing, line }

    // Cumulative length lets us animate at constant speed regardless of point density.
    const cum = [0]
    for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + haversineMeters(path[i - 1], path[i]))
    const total = cum[cum.length - 1]
    const duration = Math.min(3200, Math.max(1100, total / 6))
    const start = performance.now() + delay
    let frame = 0

    const tick = (now: number) => {
      const t = Math.min(1, Math.max(0, (now - start) / duration))
      const eased = 1 - (1 - t) ** 3
      const target = eased * total
      let i = 1
      while (i < path.length && cum[i] < target) i++
      const partial = path.slice(0, i)
      if (i < path.length) {
        const segment = cum[i] - cum[i - 1] || 1
        const f = (target - cum[i - 1]) / segment
        const a = path[i - 1]
        const b = path[i]
        partial.push({ lat: a.lat + (b.lat - a.lat) * f, lng: a.lng + (b.lng - a.lng) * f })
      }
      casing.setPath(partial)
      line.setPath(partial)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)

    return () => {
      cancelAnimationFrame(frame)
      casing.setMap(null)
      line.setMap(null)
      lines.current = null
    }
  }, [map, path, color, delay])

  useEffect(() => {
    const l = lines.current
    if (!l) return
    l.line.setOptions({ strokeOpacity: dimmed ? 0.22 : 1, zIndex: dimmed ? 2 : 4 })
    l.casing.setOptions({ strokeOpacity: dimmed ? 0.3 : 0.95, zIndex: dimmed ? 1 : 3 })
    const icons = l.line.get('icons') as google.maps.IconSequence[]
    l.line.set('icons', icons.map((s) => ({ ...s, icon: { ...s.icon, strokeOpacity: dimmed ? 0.22 : 1 } })))
  }, [dimmed, path])

  return null
}
