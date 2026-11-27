import { useEffect, useRef, useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import type * as Leaflet from 'leaflet'
import 'leaflet/dist/leaflet.css'

import { CATEGORIES, CONDITIONS, type ReportDTO } from '@/lib/categories'

export const DEFAULT_CENTER: [number, number] = [-23.5599, -46.6584]

type Props = {
  reports: ReportDTO[]
  selectedId: number | null
  onSelect: (id: number) => void
  placing: boolean
  draft: { lat: number; lng: number } | null
  onPlace: (pos: { lat: number; lng: number }) => void
}

function markerHtml(report: ReportDTO, selected: boolean) {
  const Icon = CATEGORIES[report.category]?.icon ?? CATEGORIES.obstaculo.icon
  const color = CONDITIONS[report.condition]?.color ?? '#555'
  const icon = renderToStaticMarkup(
    <Icon size={16} strokeWidth={2.5} color="#fff" aria-hidden />,
  )
  return `<div class="ra-pin${selected ? ' is-selected' : ''}" style="--pin:${color}">${icon}</div>`
}

export function AccessMap({
  reports,
  selectedId,
  onSelect,
  placing,
  draft,
  onPlace,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<Leaflet.Map | null>(null)
  const leafletRef = useRef<typeof Leaflet | null>(null)
  const layerRef = useRef<Leaflet.LayerGroup | null>(null)
  const draftRef = useRef<Leaflet.Marker | null>(null)
  // Bumped once Leaflet has loaded so the marker effects re-run.
  const [ready, setReady] = useState(0)
  const placingRef = useRef(placing)
  const onPlaceRef = useRef(onPlace)
  const onSelectRef = useRef(onSelect)
  placingRef.current = placing
  onPlaceRef.current = onPlace
  onSelectRef.current = onSelect

  // Leaflet touches `window` on import, so it is loaded only in the browser.
  useEffect(() => {
    let cancelled = false
    let observer: ResizeObserver | undefined
    import('leaflet').then((mod) => {
      const L = (mod as { default?: typeof Leaflet }).default ?? mod
      if (cancelled || !containerRef.current || mapRef.current) return
      leafletRef.current = L
      const map = L.map(containerRef.current, {
        zoomControl: false,
      }).setView(DEFAULT_CENTER, 15)
      L.control.zoom({ position: 'bottomright' }).addTo(map)
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      }).addTo(map)
      map.on('click', (e: Leaflet.LeafletMouseEvent) => {
        if (placingRef.current) onPlaceRef.current(e.latlng)
      })
      layerRef.current = L.layerGroup().addTo(map)
      mapRef.current = map
      // The map is hidden on mobile while the list is shown; resync its size.
      observer = new ResizeObserver(() => map.invalidateSize())
      observer.observe(containerRef.current)
      setReady((n) => n + 1)
    })
    return () => {
      cancelled = true
      observer?.disconnect()
      mapRef.current?.remove()
      mapRef.current = null
    }
  }, [])

  useEffect(() => {
    const L = leafletRef.current
    const layer = layerRef.current
    if (!L || !layer) return
    layer.clearLayers()
    for (const r of reports) {
      const selected = r.id === selectedId
      L.marker([r.lat, r.lng], {
        icon: L.divIcon({
          html: markerHtml(r, selected),
          className: 'ra-pin-wrap',
          iconSize: [34, 34],
          iconAnchor: [17, 17],
        }),
        title: r.title,
        keyboard: true,
        zIndexOffset: selected ? 1000 : 0,
      })
        .on('click', () => onSelectRef.current(r.id))
        .addTo(layer)
    }
  }, [reports, selectedId, ready])

  useEffect(() => {
    const map = mapRef.current
    if (!map || selectedId == null) return
    const r = reports.find((x) => x.id === selectedId)
    if (r) map.flyTo([r.lat, r.lng], Math.max(map.getZoom(), 16), { duration: 0.6 })
    // Only re-center when the selection changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId, ready])

  useEffect(() => {
    const L = leafletRef.current
    const map = mapRef.current
    if (!L || !map) return
    draftRef.current?.remove()
    draftRef.current = null
    if (draft) {
      draftRef.current = L.marker([draft.lat, draft.lng], {
        icon: L.divIcon({
          html: '<div class="ra-draft"></div>',
          className: 'ra-pin-wrap',
          iconSize: [28, 28],
          iconAnchor: [14, 14],
        }),
      }).addTo(map)
    }
  }, [draft, ready])

  return (
    <div
      ref={containerRef}
      className={`h-full w-full ${placing ? 'ra-placing' : ''}`}
      role="application"
      aria-label="Mapa de acessibilidade"
    />
  )
}
