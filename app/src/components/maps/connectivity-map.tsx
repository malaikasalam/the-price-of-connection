"use client"
import { useEffect, useMemo, useState } from "react"
import DeckGL from "@deck.gl/react"
import { MapView } from "@deck.gl/core"
import { GeoJsonLayer, PathLayer, ScatterplotLayer } from "@deck.gl/layers"
import type { Feature, Geometry, MultiLineString } from "geojson"
import { worldCountries, TIP_STYLE } from "./world"
import { SEQ_BLUE, hexToRgb } from "@/lib/colors"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"

type Country = { iso3: string; country: string; internet_pct: number | null; year: number | null; payloads_ever: number; landing_points: number }
type Cable = Feature<MultiLineString, { name: string }>
type Landing = { name: string; lat: number; lon: number }

const INITIAL = { longitude: 40, latitude: 20, zoom: 0.9, minZoom: 0.5, maxZoom: 6 }
const ramp = SEQ_BLUE.map(hexToRgb)
const colorFor = (v: number | null | undefined): [number, number, number, number] =>
  v == null ? [226, 230, 235, 255] : [...ramp[Math.min(ramp.length - 1, Math.floor((v / 100) * ramp.length))], 255] as [number, number, number, number]

/** Choropleth of internet users (%) with submarine cables and landing points overlaid. */
export default function ConnectivityMap({ countries }: { countries: Country[] }) {
  const [cables, setCables] = useState<Cable[]>([])
  const [landing, setLanding] = useState<Landing[]>([])
  const [layersOn, setLayersOn] = useState<string[]>(["cables", "landing"])
  useEffect(() => {
    fetch("/data/cables.geojson").then((r) => r.json()).then((g) => setCables(g.features)).catch(() => null)
    fetch("/data/landing_points.json").then((r) => r.json()).then(setLanding).catch(() => null)
  }, [])
  const byIso = useMemo(() => new Map(countries.map((c) => [c.iso3, c])), [countries])
  const world = useMemo(() => worldCountries(), [])
  const paths = useMemo(() => cables.flatMap((c) => c.geometry.coordinates.map((path) => ({ path, name: c.properties.name }))), [cables])
  const layers = [
    new GeoJsonLayer<{ name: string; iso3?: string }>({
      id: "countries", data: world as never, pickable: true, stroked: true, filled: true,
      getFillColor: (f: Feature<Geometry, { iso3?: string }>) => colorFor(byIso.get(f.properties.iso3 ?? "")?.internet_pct),
      // Pakistan keeps its story colour (purple outline) on the map too
      getLineColor: (f: Feature<Geometry, { iso3?: string }>) => (f.properties.iso3 === "PAK" ? [106, 76, 226, 255] : [255, 255, 255, 255]),
      getLineWidth: (f: Feature<Geometry, { iso3?: string }>) => (f.properties.iso3 === "PAK" ? 2.5 : 0.6), lineWidthUnits: "pixels",
      updateTriggers: { getFillColor: [byIso] },
    }),
    layersOn.includes("cables") && new PathLayer({ id: "cables", data: paths, getPath: (d: { path: number[][] }) => d.path as [number, number][],
      getColor: [244, 114, 48, 170], widthMinPixels: 1, pickable: true, wrapLongitude: true }),
    layersOn.includes("landing") && new ScatterplotLayer<Landing>({ id: "landing", data: landing, getPosition: (d) => [d.lon, d.lat],
      getRadius: 2, radiusUnits: "pixels", getFillColor: [60, 66, 75, 200], pickable: true }),
  ].filter(Boolean)
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-4">
        <ToggleGroup type="multiple" size="sm" variant="outline" value={layersOn} onValueChange={setLayersOn}>
          <ToggleGroupItem value="cables"><span className="inline-block h-0.5 w-4" style={{ background: "#f47230" }} />Submarine cables</ToggleGroupItem>
          <ToggleGroupItem value="landing"><span className="inline-block size-2 rounded-full bg-[#3c424b]" />Landing points</ToggleGroupItem>
        </ToggleGroup>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Internet users: 0%</span>
          <span className="h-2 w-40 rounded" style={{ background: `linear-gradient(90deg, ${SEQ_BLUE.join(",")})` }} />
          <span>100%</span>
          <span className="ml-2 inline-block size-2.5 rounded-sm bg-[#e2e6eb]" /> no data
        </div>
      </div>
      <div className="relative h-[300px] w-full sm:h-[460px] overflow-hidden rounded-md border bg-[#f3f6fa]">
        <DeckGL views={new MapView({ repeat: false })} initialViewState={INITIAL} controller layers={layers}
          getTooltip={({ object, layer }) => {
            if (!object) return null
            if (layer?.id === "countries") {
              const c = byIso.get((object as Feature<Geometry, { iso3?: string; name: string }>).properties.iso3 ?? "")
              const name = (object as Feature<Geometry, { name: string }>).properties.name
              return { text: c ? `${c.country}\n${c.internet_pct != null ? c.internet_pct.toFixed(1) + "% online (" + c.year + ")" : "no data"}\n${c.payloads_ever.toLocaleString()} satellites ever · ${c.landing_points} cable landings` : name, style: TIP_STYLE }
            }
            if (layer?.id === "cables") return { text: (object as { name: string }).name, style: TIP_STYLE }
            return { text: (object as Landing).name, style: TIP_STYLE }
          }} />
      </div>
    </div>
  )
}
