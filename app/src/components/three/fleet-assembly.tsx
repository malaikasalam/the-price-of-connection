"use client"
import { useEffect, useMemo, useRef } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import * as THREE from "three"
import { Earth, EARTH_R_KM, makePointsMaterial } from "./earth"
import { GROUP_COLOR, SCENE_BG } from "@/lib/colors"

export type Fleet = { groups: string[]; y: number[]; h: number[]; i: number[]; o: number[]; u: number[]; g: number[] }

/** Circular orbit position from altitude, inclination, node and argument of latitude (inertial frame, illustrative). */
function place(h: number, incDeg: number, raanDeg: number, uDeg: number): [number, number, number] {
  const r = 1 + h / EARTH_R_KM, d = Math.PI / 180
  const inc = incDeg * d, raan = raanDeg * d, u = uDeg * d
  const x = r * (Math.cos(raan) * Math.cos(u) - Math.sin(raan) * Math.sin(u) * Math.cos(inc))
  const y = r * (Math.sin(raan) * Math.cos(u) + Math.cos(raan) * Math.sin(u) * Math.cos(inc))
  const z = r * Math.sin(u) * Math.sin(inc)
  return [x, z, -y]
}

/**
 * Every satellite working today, sorted by launch year. Moving the year only changes the draw range,
 * so each dot keeps its place between frames (object constancy) and new launches appear where they belong.
 */
function Points({ fleet, year, groups }: { fleet: Fleet; year: number; groups: string[] }) {
  const ref = useRef<THREE.Points>(null)
  const { geo, years } = useMemo(() => {
    const idx = fleet.y.map((_, k) => k).filter((k) => groups.includes(fleet.groups[fleet.g[k]])).sort((a, b) => fleet.y[a] - fleet.y[b])
    const pos = new Float32Array(idx.length * 3), col = new Float32Array(idx.length * 3)
    idx.forEach((k, n) => {
      pos.set(place(fleet.h[k], fleet.i[k], fleet.o[k], fleet.u[k]), n * 3)
      const c = new THREE.Color(GROUP_COLOR[fleet.groups[fleet.g[k]]]); col.set([c.r, c.g, c.b], n * 3)
    })
    const g = new THREE.BufferGeometry()
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); g.setAttribute("color", new THREE.BufferAttribute(col, 3))
    return { geo: g, years: idx.map((k) => fleet.y[k]) }
  }, [fleet, groups])
  useEffect(() => {
    let n = 0
    while (n < years.length && years[n] <= year) n++
    geo.setDrawRange(0, n)
  }, [geo, years, year])
  const mat = useMemo(() => makePointsMaterial(0.018), [])
  useFrame((_, dt) => { if (ref.current) ref.current.rotation.y += dt * 0.04 })
  return <points ref={ref} geometry={geo} material={mat} />
}

export default function FleetAssembly({ fleet, year, groups, height = 420 }: { fleet: Fleet; year: number; groups: string[]; height?: number }) {
  return (
    <div className="relative w-full overflow-hidden rounded-lg border" style={{ background: SCENE_BG, height }}>
      <Canvas flat camera={{ position: [0, 1.3, 3.6], fov: 45 }}>
        <ambientLight intensity={1.6} />
        <Earth highlightId="586" />
        <Points fleet={fleet} year={year} groups={groups} />
        <OrbitControls enablePan={false} minDistance={1.5} maxDistance={14} />
      </Canvas>
    </div>
  )
}
