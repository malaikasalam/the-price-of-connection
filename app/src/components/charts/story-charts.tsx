"use client"
import { useMemo, useState } from "react"
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ComposedChart, Line, ReferenceArea, ReferenceLine,
  Scatter, ScatterChart, XAxis, YAxis, ZAxis,
} from "recharts"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { SeriesToggle } from "@/components/charts/time-charts"
import { usePlayer, PlayerBar } from "@/components/charts/player"
import { Swatches } from "@/components/story"
import {
  TYPE_COLOR, TYPE_ORDER, GRAY, PK, SERIES, FLOW_IN, FLOW_OUT, INCOME_COLOR, INCOME_ORDER, GROUP_COLOR,
} from "@/lib/colors"

const nf = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(Math.abs(v) >= 10000 ? 0 : 1)}k` : `${v}`)
const yearLabel = (_: unknown, p: readonly { payload?: { year?: number } }[]) => `${p?.[0]?.payload?.year ?? ""}`
const typeConfig = Object.fromEntries(TYPE_ORDER.map((t) => [t, { label: t, color: TYPE_COLOR[t] }])) satisfies ChartConfig

// ------------------------------------------------------------------ 2.2 Seventy years, played forward
type ByType = { year: number; Payload: number; "Rocket body": number; Debris: number; Unknown: number; total: number }
export const EVENTS = [
  { year: 1978, label: "Kessler warns of a debris cascade" },
  { year: 2007, label: "China's anti-satellite test (Fengyun 1C)" },
  { year: 2009, label: "Iridium 33 and Cosmos 2251 collide" },
  { year: 2019, label: "First Starlink batch" },
  { year: 2021, label: "Russia's anti-satellite test (Cosmos 1408)" },
]

/**
 * In-orbit population by type. Press play and the years draw in one by one on a fixed y axis,
 * so the growth is read as change of height (position), not as a rescaling axis.
 */
export function HistoryPlayer({ data }: { data: ByType[] }) {
  const p = usePlayer(data.length, { interval: 90 })
  const [on, setOn] = useState<string[]>([...TYPE_ORDER])
  const [share, setShare] = useState(false)
  const shown = data.slice(0, p.i + 1)
  const yMax = Math.ceil(Math.max(...data.map((d) => d.total)) / 5000) * 5000
  const items = TYPE_ORDER.map((t) => ({ key: t, label: t, color: TYPE_COLOR[t] }))
  const evNow = EVENTS.filter((e) => e.year <= data[p.i].year)
  const cur = data[p.i]
  return (
    <div className="grid gap-3">
      <PlayerBar label={`${cur.year}`} n={data.length} {...p}>
        <ToggleGroup type="single" size="sm" variant="outline" value={share ? "share" : "count"} onValueChange={(v) => v && setShare(v === "share")}>
          <ToggleGroupItem value="count" className="text-xs">Count</ToggleGroupItem>
          <ToggleGroupItem value="share" className="text-xs">Share (100%)</ToggleGroupItem>
        </ToggleGroup>
      </PlayerBar>
      <SeriesToggle items={items} value={on} onChange={setOn} />
      <ChartContainer config={typeConfig} className="aspect-auto h-80 w-full">
        <AreaChart data={shown} margin={{ left: 4, right: 16, top: 24 }} stackOffset={share ? "expand" : "none"}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="year" type="number" domain={[data[0].year, data.at(-1)!.year]} tickLine={false} axisLine={false} tickCount={8} allowDecimals={false} />
          <YAxis tickLine={false} axisLine={false} width={44} domain={share ? [0, 1] : [0, yMax]}
            tickFormatter={(v) => (share ? `${Math.round(v * 100)}%` : nf(v))} />
          <ChartTooltip content={<ChartTooltipContent indicator="line" labelFormatter={yearLabel} />} />
          {evNow.map((e) => (
            <ReferenceLine key={e.year} x={e.year} stroke="#64748b" strokeDasharray="3 3" />
          ))}
          {TYPE_ORDER.filter((t) => on.includes(t)).map((t) => (
            <Area key={t} dataKey={t} type="monotone" stackId="a" stroke={TYPE_COLOR[t]} fill={TYPE_COLOR[t]} fillOpacity={0.35}
              strokeWidth={2} isAnimationActive={false} />
          ))}
        </AreaChart>
      </ChartContainer>
      <ol className="grid gap-x-6 gap-y-1 text-xs text-muted-foreground sm:grid-cols-2">
        {EVENTS.map((e) => (
          <li key={e.year} className={e.year <= cur.year ? "text-foreground" : "opacity-40"}>
            <span className="mr-2 tabular-nums font-medium">{e.year}</span>{e.label}
          </li>
        ))}
      </ol>
      <div className="text-xs text-muted-foreground tabular-nums">
        In {cur.year}: {cur.total.toLocaleString()} objects in orbit, {Math.round((100 * cur.Payload) / Math.max(1, cur.total))}% of them payloads.
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ 2.1 What is up there now
/** Unit chart: 100 squares, each about 1% of everything in orbit. Count of marks encodes the share. */
export function Waffle({ counts }: { counts: Record<string, number> }) {
  const total = TYPE_ORDER.reduce((s, t) => s + (counts[t] ?? 0), 0)
  // largest remainder rounding so the squares add to exactly 100
  const raw = TYPE_ORDER.map((t) => ({ t, v: ((counts[t] ?? 0) / total) * 100 }))
  const base = raw.map((r) => ({ ...r, n: Math.floor(r.v) }))
  let left = 100 - base.reduce((s, r) => s + r.n, 0)
  ;[...base].sort((a, b) => (b.v - b.n) - (a.v - a.n)).forEach((r) => { if (left > 0) { r.n++; left-- } })
  const cells = base.flatMap((r) => Array.from({ length: r.n }, () => r.t))
  const [hv, setHv] = useState<string | null>(null)
  return (
    <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
      <div className="grid w-fit grid-cols-10 gap-1" onMouseLeave={() => setHv(null)} role="img"
        aria-label={base.map((r) => `${r.t} ${r.n}%`).join(", ")}>
        {cells.map((t, i) => (
          <span key={i} onMouseEnter={() => setHv(t)} className="size-5 rounded-[3px] transition-opacity sm:size-6"
            style={{ background: TYPE_COLOR[t], opacity: hv && hv !== t ? 0.25 : 1 }} />
        ))}
      </div>
      <ul className="grid gap-2 text-sm">
        {base.map((r) => (
          <li key={r.t} onMouseEnter={() => setHv(r.t)} onMouseLeave={() => setHv(null)}
            className={`flex items-baseline gap-2 transition-opacity ${hv && hv !== r.t ? "opacity-40" : ""}`}>
            <span className="inline-block size-3 rounded-sm" style={{ background: TYPE_COLOR[r.t] }} />
            <span className="w-24">{r.t}</span>
            <span className="font-semibold tabular-nums">{r.n}%</span>
            <span className="text-xs text-muted-foreground tabular-nums">{(counts[r.t] ?? 0).toLocaleString()}</span>
          </li>
        ))}
        <li className="pt-1 text-xs text-muted-foreground">Each square is about {Math.round(total / 100).toLocaleString()} objects.</li>
      </ul>
    </div>
  )
}

// ------------------------------------------------------------------ 2.3 Stock and flow
type Flow = { year: number; added: number; removed: number; net: number }
/** Diverging columns on one shared axis: added above zero, re-entered below, net as a line. No dual axis. */
export function FlowChart({ data, from = 1990 }: { data: Flow[]; from?: number }) {
  const d = data.filter((r) => r.year >= from)
  const cfg = { added: { label: "Added to orbit", color: FLOW_IN }, removed: { label: "Re-entered", color: FLOW_OUT },
    net: { label: "Net change", color: "#0f172a" } } satisfies ChartConfig
  return (
    <div className="grid gap-3">
      <Swatches items={[{ label: "Added to orbit (launched or newly catalogued)", color: FLOW_IN }, { label: "Re-entered and burned up", color: FLOW_OUT }, { label: "Net change", color: "#0f172a" }]} />
      <ChartContainer config={cfg} className="aspect-auto h-80 w-full">
        <ComposedChart data={d} margin={{ left: 4, right: 12, top: 8 }} stackOffset="sign">
          <CartesianGrid vertical={false} />
          <XAxis dataKey="year" tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis tickLine={false} axisLine={false} tickFormatter={(v) => nf(Math.abs(v))} width={40} />
          <ReferenceLine y={0} stroke="#0f172a" />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={yearLabel}
            formatter={(v, n) => <span className="flex w-full justify-between gap-4"><span>{cfg[n as keyof typeof cfg]?.label}</span><span className="font-mono">{Math.abs(Number(v)).toLocaleString()}</span></span>} />} />
          <Bar dataKey="added" stackId="f" fill={FLOW_IN} radius={[3, 3, 0, 0]} />
          <Bar dataKey="removed" stackId="f" fill={FLOW_OUT} radius={[3, 3, 0, 0]} />
          <Line dataKey="net" stroke="#0f172a" strokeWidth={2} dot={false} />
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

// ------------------------------------------------------------------ 2.6 Scenarios
type Scen = {
  history: { year: number; in_orbit: number }[]; years: number[]
  assumptions: { exit_rate_low: number; exit_rate_mid: number; exit_rate_high: number; added_per_year_slow: number; added_per_year_current: number; start_year: number; start_stock: number }
  scenarios: { key: string; label: string; mid: number[]; low: number[]; high: number[] }[]
}
const SC_COLOR: Record<string, string> = { slow: GRAY, current: SERIES[0], fast: SERIES[7] }
/** Fan chart: solid history, dashed scenario lines, shaded bands for the range of re-entry rates. */
export function ScenarioChart({ s }: { s: Scen }) {
  const [on, setOn] = useState(s.scenarios.map((x) => x.key))
  const a = s.assumptions
  const rows = useMemo(() => {
    const m = new Map<number, Record<string, number | number[]>>()
    s.history.forEach((h) => m.set(h.year, { year: h.year, history: h.in_orbit }))
    const start = m.get(a.start_year)!
    s.scenarios.forEach((sc) => { start[sc.key] = a.start_stock; start[`${sc.key}_band`] = [a.start_stock, a.start_stock] })
    s.years.forEach((y, k) => {
      const r: Record<string, number | number[]> = { year: y }
      s.scenarios.forEach((sc) => { r[sc.key] = sc.mid[k]; r[`${sc.key}_band`] = [sc.low[k], sc.high[k]] })
      m.set(y, r)
    })
    return [...m.values()]
  }, [s, a])
  const cfg = Object.fromEntries([["history", { label: "Recorded", color: "#0f172a" }],
    ...s.scenarios.map((x) => [x.key, { label: x.label, color: SC_COLOR[x.key] }])]) satisfies ChartConfig
  return (
    <div className="grid gap-3">
      <SeriesToggle items={s.scenarios.map((x) => ({ key: x.key, label: x.label, color: SC_COLOR[x.key] }))} value={on} onChange={setOn} />
      <ChartContainer config={cfg} className="aspect-auto h-80 w-full">
        <ComposedChart data={rows} margin={{ left: 4, right: 16, top: 16 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="year" type="number" domain={["dataMin", "dataMax"]} tickLine={false} axisLine={false} tickCount={8} allowDecimals={false} />
          <YAxis tickLine={false} axisLine={false} tickFormatter={nf} width={44} />
          <ReferenceArea x1={a.start_year} x2={s.years.at(-1)} fill="#f1f5f9" fillOpacity={0.7} />
          <ReferenceLine x={a.start_year} stroke="#64748b" strokeDasharray="3 3" label={{ value: "Today", position: "insideTopLeft", fontSize: 11, fill: "#64748b" }} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={yearLabel}
            formatter={(v, n) => Array.isArray(v) ? null : <span className="flex w-full justify-between gap-4"><span>{cfg[n as keyof typeof cfg]?.label ?? n}</span><span className="font-mono">{Number(v).toLocaleString()}</span></span>} />} />
          {s.scenarios.filter((x) => on.includes(x.key)).map((x) => (
            <Area key={`${x.key}_band`} dataKey={`${x.key}_band`} stroke="none" fill={SC_COLOR[x.key]} fillOpacity={0.15} isAnimationActive={false} legendType="none" />
          ))}
          <Line dataKey="history" stroke="#0f172a" strokeWidth={2.5} dot={false} />
          {s.scenarios.filter((x) => on.includes(x.key)).map((x) => (
            <Line key={x.key} dataKey={x.key} stroke={SC_COLOR[x.key]} strokeWidth={2} strokeDasharray="6 4" dot={false} />
          ))}
        </ComposedChart>
      </ChartContainer>
      <p className="text-xs text-muted-foreground">
        Model: next year = this year + objects added − re-entries. Re-entries are {(a.exit_rate_mid * 100).toFixed(1)}% of the stock each year
        (the 2021 to 2025 average); the shaded band uses the lowest ({(a.exit_rate_low * 100).toFixed(1)}%) and highest ({(a.exit_rate_high * 100).toFixed(1)}%) yearly rates.
        Objects added per year: {a.added_per_year_slow.toLocaleString()} (2015 to 2019 pace) or {a.added_per_year_current.toLocaleString()} (2023 to 2025 pace). These are scenarios, not forecasts.
      </p>
    </div>
  )
}

// ------------------------------------------------------------------ 2.4 Shells filling up
export type ShellFrames = { bin_km: number; bins: number[]; groups: string[]; frames: { year: number; counts: Record<string, number[]> }[] }
/** Histogram of today's working satellites per 25 km shell, drawn cumulatively by launch year on a fixed axis. */
export function ShellsChart({ s, i }: { s: ShellFrames; i: number }) {
  const last = s.frames.at(-1)!
  const yMax = Math.max(...s.bins.map((_, b) => s.groups.reduce((t, g) => t + last.counts[g][b], 0)))
  const f = s.frames[i]
  const rows = s.bins.map((b, k) => ({ bin: b, ...Object.fromEntries(s.groups.map((g) => [g, f.counts[g][k]])) }))
  const cfg = Object.fromEntries(s.groups.map((g) => [g, { label: g, color: GROUP_COLOR[g] }])) satisfies ChartConfig
  return (
    <ChartContainer config={cfg} className="aspect-auto h-72 w-full">
      <BarChart data={rows} margin={{ left: 4, right: 12, top: 8 }} barCategoryGap={1}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="bin" tickLine={false} axisLine={false} interval={7} tickFormatter={(v) => `${v} km`} />
        <YAxis tickLine={false} axisLine={false} width={44} domain={[0, Math.ceil(yMax / 500) * 500]} tickFormatter={nf} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(l) => `${l} to ${Number(l) + s.bin_km} km`} />} />
        {s.groups.map((g, k) => (
          <Bar key={g} dataKey={g} stackId="a" fill={GROUP_COLOR[g]} isAnimationActive={false} radius={k === s.groups.length - 1 ? [2, 2, 0, 0] : 0} />
        ))}
      </BarChart>
    </ChartContainer>
  )
}

// ------------------------------------------------------------------ 3.2 Aluminium oxide with an uncertainty band
type Al = { year: number; payload_reentries: number; al2o3_low_t: number; al2o3_mid_t: number; al2o3_high_t: number }
export function Al2o3Band({ data, partialYear }: { data: Al[]; partialYear?: number }) {
  const [mode, setMode] = useState<"year" | "cum">("year")
  const rows = useMemo(() => {
    if (mode === "year") return data.map((r) => ({ year: r.year, mid: r.al2o3_mid_t, band: [r.al2o3_low_t, r.al2o3_high_t], n: r.payload_reentries }))
    const out: { year: number; mid: number; band: number[]; n: number }[] = []
    let lo = 0, mid = 0, hi = 0
    for (const r of data) {
      lo += r.al2o3_low_t; mid += r.al2o3_mid_t; hi += r.al2o3_high_t
      out.push({ year: r.year, mid: +mid.toFixed(1), band: [+lo.toFixed(1), +hi.toFixed(1)], n: r.payload_reentries })
    }
    return out
  }, [data, mode])
  const color = SERIES[3]
  const cfg = { mid: { label: "Mid estimate", color }, band: { label: "Low to high", color } } satisfies ChartConfig
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Swatches items={[{ label: "Mid estimate", color }, { label: "Range from low and high mass assumptions", color: "#f8dd9a" }]} />
        <ToggleGroup type="single" size="sm" variant="outline" value={mode} onValueChange={(v) => v && setMode(v as typeof mode)}>
          <ToggleGroupItem value="year" className="text-xs">Per year</ToggleGroupItem>
          <ToggleGroupItem value="cum" className="text-xs">Running total</ToggleGroupItem>
        </ToggleGroup>
      </div>
      <ChartContainer config={cfg} className="aspect-auto h-80 w-full">
        <ComposedChart data={rows} margin={{ left: 4, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="year" tickLine={false} axisLine={false} minTickGap={16} />
          <YAxis tickLine={false} axisLine={false} width={48} unit=" t" />
          {partialYear && <ReferenceArea x1={partialYear - 0.5} x2={partialYear + 0.5} fill="#f1f5f9" />}
          <ChartTooltip content={<ChartTooltipContent hideIndicator labelFormatter={yearLabel} formatter={(_v, n, item) => {
            if (n !== "mid") return null
            const p = item.payload as { mid: number; band: number[]; n: number; year: number }
            return <div className="grid gap-0.5"><span className="font-mono font-medium">~{p.mid.toFixed(1)} t (range {p.band[0]} to {p.band[1]} t)</span>
              <span className="text-muted-foreground">{p.n.toLocaleString()} payloads burned up that year{p.year === partialYear ? " (year to date)" : ""}</span></div>
          }} />} />
          <Area dataKey="band" stroke="none" fill={color} fillOpacity={0.25} isAnimationActive={false} />
          <Line dataKey="mid" stroke={color} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
        </ComposedChart>
      </ChartContainer>
    </div>
  )
}

// ------------------------------------------------------------------ 1.4 The wealth check
type Country = { iso3: string; country: string; income?: string; internet_pct: number | null; year: number | null; payloads_ever: number; landing_points: number }
type Wealth = { overall: { spearman: number; n: number }; groups: { income: string; spearman: number; n: number; median_internet: number }[] }

function ScatterPanel({ pts, height, colorBy, title, compact }: { pts: (Country & { x: number; y: number })[]; height: number; colorBy: "income" | "single"; title?: string; compact?: boolean }) {
  const pak = pts.filter((d) => d.iso3 === "PAK"), rest = pts.filter((d) => d.iso3 !== "PAK")
  const groups = colorBy === "income" ? INCOME_ORDER.map((g) => ({ g, d: rest.filter((r) => r.income === g) })) : [{ g: "all", d: rest }]
  return (
    <div className="min-w-0">
      {title && <div className="mb-1 text-xs font-medium">{title}</div>}
      <ChartContainer config={{ x: { label: "Satellites" } }} className="aspect-auto w-full" style={{ height }}>
        <ScatterChart margin={{ left: 0, right: 8, top: 6, bottom: compact ? 0 : 16 }}>
          <CartesianGrid />
          <XAxis type="number" dataKey="x" scale="log" domain={[1, 30000]} tickLine={false} axisLine={false}
            ticks={[1, 11, 101, 1001, 10001]} tickFormatter={(v) => nf(v - 1)}
            label={compact ? undefined : { value: "Satellites ever launched (log scale, zero on the left edge)", position: "insideBottom", offset: -8, className: "fill-muted-foreground text-xs" }} />
          <YAxis type="number" dataKey="y" domain={[0, 100]} unit="%" tickLine={false} axisLine={false} width={40} />
          <ZAxis range={[compact ? 22 : 40, compact ? 22 : 40]} />
          <ChartTooltip cursor={false} content={({ active, payload }) => {
            const p = active && payload?.[0]?.payload as (Country & { y: number }) | undefined
            if (!p) return null
            return <div className="rounded-md border bg-popover px-3 py-2 text-xs shadow-md">
              <div className="font-medium">{p.country}</div>
              <div>{p.y.toFixed(1)}% online ({p.year})</div>
              <div className="text-muted-foreground">{p.payloads_ever.toLocaleString()} satellites ever · {p.income}</div></div>
          }} />
          {groups.map(({ g, d }) => <Scatter key={g} data={d} fill={colorBy === "income" ? INCOME_COLOR[g] : "#519ced"} fillOpacity={0.85} isAnimationActive={false} />)}
          <Scatter data={pak} fill="#ffffff" stroke={PK} strokeWidth={3} isAnimationActive={false} />
        </ScatterChart>
      </ChartContainer>
    </div>
  )
}

/** All countries in one panel, or split into small multiples by income group: the split is the test for the confounder. */
export function WealthCheck({ data, w }: { data: Country[]; w: Wealth }) {
  const [split, setSplit] = useState(false)
  const pts = data.filter((d) => d.internet_pct != null && d.income).map((d) => ({ ...d, x: d.payloads_ever + 1, y: d.internet_pct as number }))
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Swatches items={[...INCOME_ORDER.map((g) => ({ label: g, color: INCOME_COLOR[g] })), { label: "Pakistan", color: PK, ring: true }]} />
        <ToggleGroup type="single" size="sm" variant="outline" value={split ? "split" : "all"} onValueChange={(v) => v && setSplit(v === "split")}>
          <ToggleGroupItem value="all" className="text-xs">All countries</ToggleGroupItem>
          <ToggleGroupItem value="split" className="text-xs">Split by income group</ToggleGroupItem>
        </ToggleGroup>
      </div>
      {!split ? (
        <>
          <ScatterPanel pts={pts} height={340} colorBy="income" />
          <div className="text-xs text-muted-foreground">All {w.overall.n} countries together: Spearman ρ = {w.overall.spearman.toFixed(2)}. Notice how the colours already sort from bottom left (light) to top right (dark).</div>
        </>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {INCOME_ORDER.map((g) => {
            const st = w.groups.find((x) => x.income === g)
            return <ScatterPanel key={g} compact pts={pts.filter((p) => p.income === g)} height={190} colorBy="income"
              title={`${g} · ρ = ${st ? st.spearman.toFixed(2) : "?"} · median ${st?.median_internet ?? "?"}% online`} />
          })}
        </div>
      )}
    </div>
  )
}

// ------------------------------------------------------------------ 1.3 Cables and coastlines
type LG = { group: string; n: number; q1: number; median: number; q3: number; points: { iso3: string; country: string; v: number; income?: string }[] }
/** Strip plot with a box: every country is a dot, so nothing is hidden behind an average. Position on a common scale. */
export function LandingStrip({ groups }: { groups: LG[] }) {
  const [hv, setHv] = useState<string | null>(null)
  const W = 640, rowH = 46, left = 150, right = 16, top = 22
  const H = top + groups.length * rowH + 8
  const x = (v: number) => left + (v / 100) * (W - left - right)
  const jitter = (s: string) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return ((h % 1000) / 1000 - 0.5) * 22 }
  const hp = hv ? groups.flatMap((g) => g.points).find((p) => p.iso3 === hv) : null
  return (
    <div className="grid gap-2">
      <div className="min-h-5 text-xs text-muted-foreground">
        {hp ? <><span className="font-medium text-foreground">{hp.country}</span>: {hp.v}% online · {hp.income}</> : "Hover a dot to see the country."}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Internet use by number of cable landing points">
        {[0, 25, 50, 75, 100].map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={top - 6} y2={H - 4} stroke="#e5e7eb" />
            <text x={x(t)} y={12} textAnchor="middle" fontSize={11} fill="#6b7280">{t}%</text>
          </g>
        ))}
        {groups.map((g, k) => {
          const cy = top + k * rowH + rowH / 2
          return (
            <g key={g.group}>
              <text x={left - 10} y={cy - 4} textAnchor="end" fontSize={12} fill="#111827">{g.group}</text>
              <text x={left - 10} y={cy + 11} textAnchor="end" fontSize={10} fill="#6b7280">{g.n} countries</text>
              <rect x={x(g.q1)} y={cy - 14} width={x(g.q3) - x(g.q1)} height={28} fill="#e2e8f0" rx={3} />
              {g.points.map((p) => (
                <circle key={p.iso3} cx={x(p.v)} cy={cy + jitter(p.iso3)} r={p.iso3 === "PAK" ? 5.5 : 3}
                  fill={p.iso3 === "PAK" ? "#fff" : p.income ? INCOME_COLOR[p.income] : GRAY}
                  stroke={p.iso3 === "PAK" ? PK : "none"} strokeWidth={p.iso3 === "PAK" ? 3 : 0}
                  opacity={hv && hv !== p.iso3 ? 0.35 : 0.9}
                  onMouseEnter={() => setHv(p.iso3)} onMouseLeave={() => setHv(null)} />
              ))}
              <line x1={x(g.median)} x2={x(g.median)} y1={cy - 16} y2={cy + 16} stroke="#0f172a" strokeWidth={2.5} />
            </g>
          )
        })}
      </svg>
      <Swatches items={[...INCOME_ORDER.map((g) => ({ label: g, color: INCOME_COLOR[g] })), { label: "Pakistan", color: PK, ring: true }, { label: "Median (line) and middle half (box)", color: "#94a3b8" }]} />
    </div>
  )
}

// ------------------------------------------------------------------ 3.3 Climate and capacity
/** Bullet style bar: today's safe capacity is 100%; the shaded part is what high emissions could take away by 2100. */
export function CapacityBullet({ low, high }: { low: number; high: number }) {
  return (
    <div className="grid gap-3">
      <div className="relative h-10 w-full overflow-hidden rounded-md bg-slate-200">
        <div className="absolute inset-y-0 left-0 bg-[#257de0]" style={{ width: `${100 - high}%` }} />
        <div className="absolute inset-y-0 bg-[repeating-linear-gradient(45deg,#257de0_0_6px,#9dc8f7_6px_12px)]" style={{ left: `${100 - high}%`, width: `${high - low}%` }} />
      </div>
      <div className="relative h-5 text-xs text-muted-foreground">
        <span className="absolute left-0">0%</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${100 - high}%` }}>{100 - high}%</span>
        <span className="absolute -translate-x-1/2" style={{ left: `${100 - low}%` }}>{100 - low}%</span>
        <span className="absolute right-0">100% (today)</span>
      </div>
      <Swatches items={[{ label: "Capacity left even in the worst case", color: "#257de0" }, { label: "Uncertain range", color: "#9dc8f7" }, { label: "Capacity lost", color: "#cbd5e1" }]} />
    </div>
  )
}
