"use client"
import { useEffect, useMemo, useState } from "react"
import dynamic from "next/dynamic"
import type { Fleet } from "@/components/three/fleet-assembly"
import { ShellsChart, type ShellFrames } from "@/components/charts/story-charts"
import { usePlayer, PlayerBar } from "@/components/charts/player"
import { SeriesToggle } from "@/components/charts/time-charts"
import { GROUP_COLOR } from "@/lib/colors"

const FleetAssembly = dynamic(() => import("@/components/three/fleet-assembly"), {
  ssr: false, loading: () => <div className="flex h-[420px] items-center justify-center text-sm text-muted-foreground">Loading 3D scene…</div>,
})

function useFleet() {
  const [fleet, setFleet] = useState<Fleet | null>(null)
  useEffect(() => { fetch("/data/fleet_compact.json").then((r) => r.json()).then(setFleet).catch(() => null) }, [])
  return fleet
}

/**
 * Linked views: one year drives both the 3D globe and the altitude histogram.
 * The same colours mark the same constellation in both (similarity), and dots of one constellation
 * appear together in the same shell (common fate).
 */
export function FleetStory({ shells }: { shells: ShellFrames }) {
  const fleet = useFleet()
  const years = shells.frames.map((f) => f.year)
  const p = usePlayer(years.length, { interval: 650 })
  const [groups, setGroups] = useState(shells.groups)
  const year = years[p.i]
  const working = useMemo(() => fleet ? fleet.y.filter((y, k) => y <= year && groups.includes(fleet.groups[fleet.g[k]])).length : 0, [fleet, year, groups])
  const total = fleet ? fleet.y.filter((_, k) => groups.includes(fleet.groups[fleet.g[k]])).length : 0
  const filtered: ShellFrames = useMemo(() => ({ ...shells, groups: shells.groups.filter((g) => groups.includes(g)) }), [shells, groups])
  return (
    <div className="grid gap-4">
      <PlayerBar label={`${year}`} n={years.length} {...p}>
        <span className="text-sm text-muted-foreground tabular-nums">{working.toLocaleString()} of {total.toLocaleString()} working satellites launched by now</span>
      </PlayerBar>
      <SeriesToggle items={shells.groups.map((g) => ({ key: g, label: g, color: GROUP_COLOR[g] }))} value={groups} onChange={setGroups} />
      <div className="grid gap-4 xl:grid-cols-2">
        {fleet ? <FleetAssembly fleet={fleet} year={year} groups={groups} /> : <div className="h-[420px] rounded-lg border" />}
        <div className="grid content-start gap-2">
          <div className="text-xs font-medium text-muted-foreground">Working satellites per 25 km altitude shell, 200 to 2,000 km</div>
          <ShellsChart s={filtered} i={p.i} />
        </div>
      </div>
      <p className="text-xs text-muted-foreground">
        Only satellites still working today, placed on their real orbits (altitude, tilt and plane from their latest element sets) and revealed in their launch year.
        Satellites that already burned up are not shown, so early years look emptier than they really were. Pakistan is outlined on the globe.
      </p>
    </div>
  )
}

/** Hero version for the prologue: just the globe, autoplaying from the oldest working satellite to today. */
export function FleetHero() {
  const fleet = useFleet()
  if (!fleet) return <div className="flex h-[460px] items-center justify-center rounded-lg border text-sm text-muted-foreground">Loading 3D scene…</div>
  return <FleetHeroInner fleet={fleet} />
}

function FleetHeroInner({ fleet }: { fleet: Fleet }) {
  const years = useMemo(() => [...new Set(fleet.y)].sort((a, b) => a - b).filter((y) => y >= 1990), [fleet])
  const p = usePlayer(years.length, { interval: 260 })
  const year = years[p.i]
  const working = fleet.y.filter((y) => y <= year).length
  return (
    <div className="grid gap-3">
      <FleetAssembly fleet={fleet} year={year} groups={fleet.groups} height={460} />
      <PlayerBar label={`${year}`} n={years.length} {...p}>
        <span className="text-sm text-muted-foreground tabular-nums">{working.toLocaleString()} working satellites</span>
      </PlayerBar>
    </div>
  )
}
