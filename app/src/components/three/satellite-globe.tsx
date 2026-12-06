"use client"
import { useEffect, useMemo, useRef, useState } from "react"
import { Canvas, useFrame, type ThreeEvent } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import * as THREE from "three"
import { json2satrec, propagate, gstime, eciToEcf, type SatRec } from "satellite.js"
import { Earth, ecfToVec, makePointsMaterial, SceneTooltip, EARTH_R_KM } from "./earth"
import { SERIES, GRAY, SCENE_BG } from "@/lib/colors"
import { Slider } from "@/components/ui/slider"
import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { Pause, Play } from "lucide-react"

type Rec = { OBJECT_NAME: string; NORAD_CAT_ID: number; constellation: string; over_pakistan: boolean } & Record<string, unknown>
type Sat = { s: SatRec; name: string; id: number; group: string; pk: boolean }
const GROUPS = [
  { key: "Starlink", label: "Starlink", color: SERIES[0] },
  { key: "OneWeb", label: "OneWeb", color: SERIES[4] },
  { key: "Other", label: "All other satellites", color: GRAY },
]
const groupOf = (c: string) => (c === "Starlink" || c === "OneWeb" ? c : "Other")

function Sats({ sats, playing, speed, onHover, altsRef }: { sats: Sat[]; playing: boolean; speed: number;
  onHover: (i: number | null, e?: ThreeEvent<PointerEvent>) => void; altsRef: React.RefObject<Float32Array | null> }) {
  const geo = useMemo(() => new THREE.BufferGeometry(), [])
  const mat = useMemo(() => makePointsMaterial(0.02), [])
  const t = useRef(0), last = useRef(1)
  useEffect(() => { t.current = Date.now() }, [])
  useEffect(() => {
    const c = new Float32Array(sats.length * 3)
    sats.forEach((r, i) => { const col = new THREE.Color(GROUPS.find((g) => g.key === r.group)!.color); c.set([col.r, col.g, col.b], i * 3) })
    geo.setAttribute("color", new THREE.BufferAttribute(c, 3))
    last.current = 1
  }, [geo, sats])
  useFrame((_, dt) => {
    if (!t.current) return
    if (playing) t.current += dt * 1000 * speed
    last.current += dt
    if (last.current < 0.15) return
    if (!playing && geo.getAttribute("position")?.count === sats.length) return
    last.current = 0
    const date = new Date(t.current), gmst = gstime(date)
    const pos = new Float32Array(sats.length * 3), alt = new Float32Array(sats.length)
    for (let i = 0; i < sats.length; i++) {
      const p = propagate(sats[i].s, date)?.position
      if (!p || typeof p === "boolean" || Number.isNaN(p.x)) continue
      const e = eciToEcf(p, gmst)
      pos.set(ecfToVec(e.x, e.y, e.z), i * 3)
      alt[i] = Math.hypot(p.x, p.y, p.z) - EARTH_R_KM
    }
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3))
    geo.computeBoundingSphere()
    altsRef.current = alt
  })
  return <points geometry={geo} material={mat}
    onPointerMove={(e) => { e.stopPropagation(); onHover(e.index ?? null, e) }} onPointerOut={() => onHover(null)} />
}

/** Live 3D globe: every active satellite propagated in the browser with SGP4. Hover a dot for its name and altitude. */
export default function SatelliteGlobe() {
  const [all, setAll] = useState<Sat[] | null>(null)
  const [err, setErr] = useState(false)
  const [speed, setSpeed] = useState(30)
  const [playing, setPlaying] = useState(true)
  const [groups, setGroups] = useState<string[]>(GROUPS.map((g) => g.key))
  const [pkOnly, setPkOnly] = useState(false)
  const [tip, setTip] = useState<{ x: number; y: number; lines: string[] } | null>(null)
  const altsRef = useRef<Float32Array | null>(null)
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    fetch("/data/satellites_omm.json").then((r) => { if (!r.ok) throw new Error(); return r.json() })
      .then((rows: Rec[]) => setAll(rows.map((r) => ({ s: json2satrec(r as never), name: r.OBJECT_NAME, id: r.NORAD_CAT_ID, group: groupOf(r.constellation), pk: r.over_pakistan }))))
      .catch(() => setErr(true))
  }, [])
  const sats = useMemo(() => all?.filter((s) => groups.includes(s.group) && (!pkOnly || s.pk)) ?? [], [all, groups, pkOnly])
  const counts = useMemo(() => Object.fromEntries(GROUPS.map((g) => [g.key, all?.filter((s) => s.group === g.key && (!pkOnly || s.pk)).length ?? 0])), [all, pkOnly])
  const onHover = (i: number | null, e?: ThreeEvent<PointerEvent>) => {
    if (i == null || !e || !box.current || !sats[i]) { setTip(null); return }
    const r = box.current.getBoundingClientRect(), s = sats[i], alt = altsRef.current?.[i]
    setTip({ x: e.nativeEvent.clientX - r.left, y: e.nativeEvent.clientY - r.top,
      lines: [s.name, `${s.group === "Other" ? "Other operator" : s.group} · NORAD ${s.id}`, alt ? `Altitude ${Math.round(alt).toLocaleString()} km` : "", s.pk ? "Crossed Pakistan in the last 24 h" : ""].filter(Boolean) })
  }
  if (err) return <div className="flex h-96 items-center justify-center text-sm text-muted-foreground">Data not generated yet: run notebook 02.</div>
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <ToggleGroup type="multiple" size="sm" variant="outline" value={groups} onValueChange={(v) => v.length && setGroups(v)}>
          {GROUPS.map((g) => <ToggleGroupItem key={g.key} value={g.key} className="gap-1.5">
            <span className="inline-block size-2.5 rounded-full" style={{ background: g.color }} />{g.label} <span className="text-muted-foreground tabular-nums">{counts[g.key].toLocaleString()}</span>
          </ToggleGroupItem>)}
        </ToggleGroup>
        <ToggleGroup type="single" size="sm" variant="outline" value={pkOnly ? "pk" : "all"} onValueChange={(v) => v && setPkOnly(v === "pk")}>
          <ToggleGroupItem value="all">Everywhere</ToggleGroupItem>
          <ToggleGroupItem value="pk">Passed over Pakistan today</ToggleGroupItem>
        </ToggleGroup>
        <div className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
          <Button size="icon" variant="outline" className="size-8" onClick={() => setPlaying(!playing)} aria-label={playing ? "Pause" : "Play"}>
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
          </Button>
          <span>Speed</span>
          <Slider className="w-24 sm:w-28" min={1} max={300} step={1} value={[speed]} onValueChange={(v) => setSpeed(v[0])} />
          <span className="w-10 tabular-nums">{speed}×</span>
        </div>
      </div>
      <div ref={box} className="relative h-[340px] w-full sm:h-[480px] overflow-hidden rounded-lg border" style={{ background: SCENE_BG }}>
        {!all ? <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading orbital elements…</div> : (
          <Canvas flat camera={{ position: [0, 1.4, 3.4], fov: 45 }} raycaster={{ params: { Points: { threshold: 0.015 } } as never }}>
            <ambientLight intensity={1.6} /><directionalLight position={[5, 3, 5]} intensity={1.2} />
            <Earth highlightId="586" />
            <Sats sats={sats} playing={playing} speed={speed} onHover={onHover} altsRef={altsRef} />
            <OrbitControls enablePan={false} minDistance={1.5} maxDistance={12} />
          </Canvas>)}
        <SceneTooltip tip={tip} />
      </div>
      <p className="text-xs text-muted-foreground">Hover a dot to see the satellite. Drag to rotate, scroll to zoom out to GPS and GEO orbits. Pakistan is outlined in purple.</p>
    </div>
  )
}
