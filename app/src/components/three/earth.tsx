"use client"
import { useMemo } from "react"
import * as THREE from "three"
import { feature, mesh } from "topojson-client"
import type { Topology, GeometryCollection } from "topojson-specification"
import world from "world-atlas/countries-110m.json"
import { EARTH_FILL, EARTH_LINES, PK } from "@/lib/colors"

export const EARTH_R_KM = 6378.137

/** lat/lon in degrees and altitude in km -> three.js coordinates (Earth radius = 1, Y up, Earth-fixed frame). */
export function geoToVec(latDeg: number, lonDeg: number, altKm = 0): [number, number, number] {
  const r = 1 + altKm / EARTH_R_KM
  const lat = (latDeg * Math.PI) / 180, lon = (lonDeg * Math.PI) / 180
  return [r * Math.cos(lat) * Math.cos(lon), r * Math.sin(lat), -r * Math.cos(lat) * Math.sin(lon)]
}
/** Earth-fixed (ECF) km -> three.js coordinates, same frame as geoToVec. */
export function ecfToVec(x: number, y: number, z: number): [number, number, number] {
  return [x / EARTH_R_KM, z / EARTH_R_KM, -y / EARTH_R_KM]
}

/** Dark sphere with country borders; optional highlighted country (ISO numeric id) outline. */
export function Earth({ highlightId }: { highlightId?: string }) {
  const { borders, highlight } = useMemo(() => {
    const topo = world as unknown as Topology<{ countries: GeometryCollection }>
    const toPositions = (lines: number[][][]) => {
      const pos: number[] = []
      for (const line of lines) for (let i = 0; i < line.length - 1; i++) {
        pos.push(...geoToVec(line[i][1], line[i][0], 2), ...geoToVec(line[i + 1][1], line[i + 1][0], 2))
      }
      return new Float32Array(pos)
    }
    const m = mesh(topo, topo.objects.countries) as unknown as { coordinates: number[][][] }
    let hl: Float32Array | null = null
    if (highlightId) {
      const fc = feature(topo, topo.objects.countries) as unknown as { features: { id: string; geometry: { type: string; coordinates: number[][][] | number[][][][] } }[] }
      const f = fc.features.find((x) => x.id === highlightId)
      if (f) {
        const rings = f.geometry.type === "Polygon" ? (f.geometry.coordinates as number[][][]) : (f.geometry.coordinates as number[][][][]).flat()
        hl = toPositions(rings)
      }
    }
    return { borders: toPositions(m.coordinates), highlight: hl }
  }, [highlightId])
  return (
    <group>
      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshBasicMaterial color={EARTH_FILL} />
      </mesh>
      <lineSegments>
        <bufferGeometry><bufferAttribute attach="attributes-position" args={[borders, 3]} /></bufferGeometry>
        <lineBasicMaterial color={EARTH_LINES} />
      </lineSegments>
      {highlight && (
        <lineSegments>
          <bufferGeometry><bufferAttribute attach="attributes-position" args={[highlight, 3]} /></bufferGeometry>
          <lineBasicMaterial color={PK} linewidth={2} />
        </lineSegments>
      )}
    </group>
  )
}

export function makePointsMaterial(size = 0.012) {
  return new THREE.PointsMaterial({ size, vertexColors: true, sizeAttenuation: true })
}

/** Floating tooltip for 3D scenes, placed at the pointer inside the canvas container. */
export function SceneTooltip({ tip }: { tip: { x: number; y: number; lines: string[] } | null }) {
  if (!tip) return null
  return (
    <div className="pointer-events-none absolute z-10 rounded-md border bg-popover px-3 py-2 text-xs shadow-md"
      style={{ left: tip.x + 14, top: tip.y + 14, maxWidth: 260 }}>
      <div className="font-medium">{tip.lines[0]}</div>
      {tip.lines.slice(1).map((l) => <div key={l} className="text-muted-foreground">{l}</div>)}
    </div>
  )
}
