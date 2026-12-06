"use client"
import { useState } from "react"
import { Area, AreaChart, Bar, BarChart, Brush, CartesianGrid, XAxis, YAxis } from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { TYPE_COLOR, TYPE_ORDER, SERIES, GRAY } from "@/lib/colors"

const typeConfig = Object.fromEntries(TYPE_ORDER.map((t) => [t, { label: t, color: TYPE_COLOR[t] }])) satisfies ChartConfig
const nf = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(v >= 10000 ? 0 : 1)}k` : `${v}`)
const yearLabel = (_: unknown, p: readonly { payload?: { year?: number } }[]) => `${p?.[0]?.payload?.year ?? ""}`

/** Clickable legend: each item shows or hides its series. Colour stays with the series. */
export function SeriesToggle({ items, value, onChange }: { items: { key: string; label: string; color: string }[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <ToggleGroup type="multiple" size="sm" variant="outline" value={value} onValueChange={(v) => v.length && onChange(v)} className="flex-wrap">
      {items.map((i) => (
        <ToggleGroupItem key={i.key} value={i.key} className="gap-1.5 text-xs">
          <span className="inline-block size-2.5 rounded-full" style={{ background: i.color }} />{i.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
const typeItems = TYPE_ORDER.map((t) => ({ key: t, label: t, color: TYPE_COLOR[t] }))
function YearBrush({ n, startIndex = 0 }: { n: number; startIndex?: number }) {
  return <Brush dataKey="year" height={22} stroke="#257de0" fill="#ffffff" travellerWidth={8} startIndex={startIndex} endIndex={n - 1} tickFormatter={(v) => `${v}`} />
}

type ByType = { year: number; Payload: number; "Rocket body": number; Debris: number; Unknown: number; total: number }

/** In-orbit population by object type, stacked. Toggle types; drag the slider to zoom into years. */
export function PopulationArea({ data, height = 320, brush = true }: { data: ByType[]; height?: number; brush?: boolean }) {
  const [on, setOn] = useState<string[]>([...TYPE_ORDER])
  return (
    <div className="grid gap-3">
      <SeriesToggle items={typeItems} value={on} onChange={setOn} />
      <ChartContainer config={typeConfig} className="aspect-auto w-full" style={{ height }}>
        <AreaChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="year" tickLine={false} axisLine={false} minTickGap={24} />
          <YAxis tickLine={false} axisLine={false} tickFormatter={nf} width={40} />
          <ChartTooltip content={<ChartTooltipContent indicator="line" labelFormatter={yearLabel} />} />
          {TYPE_ORDER.filter((t) => on.includes(t)).map((t) => (
            <Area key={t} dataKey={t} type="monotone" stackId="a" stroke={TYPE_COLOR[t]} fill={TYPE_COLOR[t]} fillOpacity={0.35} strokeWidth={2} />
          ))}
          {brush && <YearBrush n={data.length} />}
        </AreaChart>
      </ChartContainer>
    </div>
  )
}

/** Re-entries per year by type, stacked columns, with type toggles and a year slider. */
export function ReentriesColumns({ data, from = 1990 }: { data: ByType[]; from?: number }) {
  const [on, setOn] = useState<string[]>([...TYPE_ORDER])
  const d = data.filter((r) => r.year >= from)
  const shown = TYPE_ORDER.filter((t) => on.includes(t))
  return (
    <div className="grid gap-3">
      <SeriesToggle items={typeItems} value={on} onChange={setOn} />
      <ChartContainer config={typeConfig} className="aspect-auto h-80 w-full">
        <BarChart data={d} margin={{ left: 4, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="year" tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis tickLine={false} axisLine={false} tickFormatter={nf} width={40} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={yearLabel} />} />
          {shown.map((t, i) => (
            <Bar key={t} dataKey={t} stackId="a" fill={TYPE_COLOR[t]} stroke="#ffffff" strokeWidth={1} radius={i === shown.length - 1 ? [4, 4, 0, 0] : 0} />
          ))}
          <YearBrush n={d.length} />
        </BarChart>
      </ChartContainer>
    </div>
  )
}

type Hourly = { hour_pkt: string; overhead: number; Starlink: number; OneWeb: number; Other: number }
export function OverheadArea({ data }: { data: Hourly[] }) {
  const items = [{ key: "Starlink", label: "Starlink", color: SERIES[0] }, { key: "OneWeb", label: "OneWeb", color: SERIES[4] }, { key: "Other", label: "All other satellites", color: GRAY }]
  const [on, setOn] = useState(items.map((i) => i.key))
  const cfg = Object.fromEntries(items.map((i) => [i.key, { label: i.label, color: i.color }])) satisfies ChartConfig
  return (
    <div className="grid gap-3">
      <SeriesToggle items={items} value={on} onChange={setOn} />
      <ChartContainer config={cfg} className="aspect-auto h-72 w-full">
        <AreaChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="hour_pkt" tickLine={false} axisLine={false} minTickGap={20} />
          <YAxis tickLine={false} axisLine={false} width={36} />
          <ChartTooltip content={<ChartTooltipContent indicator="line" labelFormatter={(l) => `${l} Pakistan time`} />} />
          {items.filter((i) => on.includes(i.key)).map((i) => (
            <Area key={i.key} dataKey={i.key} stackId="a" type="monotone" stroke={i.color} fill={i.color} fillOpacity={0.35} strokeWidth={2} />
          ))}
        </AreaChart>
      </ChartContainer>
    </div>
  )
}

type Outcome = { year: number; Success?: number; Failure?: number; "Partial Failure"?: number; "Prelaunch Failure"?: number }
export function LaunchOutcomeColumns({ data }: { data: Outcome[] }) {
  const d = data.map((r) => ({ year: r.year, Success: r.Success ?? 0,
    Failure: (r.Failure ?? 0) + (r["Partial Failure"] ?? 0) + (r["Prelaunch Failure"] ?? 0) }))
  const items = [{ key: "Success", label: "Success", color: SERIES[0] }, { key: "Failure", label: "Failure (any kind)", color: SERIES[7] }]
  const [on, setOn] = useState(items.map((i) => i.key))
  const cfg = Object.fromEntries(items.map((i) => [i.key, { label: i.label, color: i.color }])) satisfies ChartConfig
  const shown = items.filter((i) => on.includes(i.key))
  return (
    <div className="grid gap-3">
      <SeriesToggle items={items} value={on} onChange={setOn} />
      <ChartContainer config={cfg} className="aspect-auto h-72 w-full">
        <BarChart data={d} margin={{ left: 4, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="year" tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis tickLine={false} axisLine={false} width={32} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={yearLabel} />} />
          {shown.map((i, k) => <Bar key={i.key} dataKey={i.key} stackId="a" fill={i.color} stroke="#ffffff" radius={k === shown.length - 1 ? [4, 4, 0, 0] : 0} />)}
          <YearBrush n={d.length} />
        </BarChart>
      </ChartContainer>
    </div>
  )
}
