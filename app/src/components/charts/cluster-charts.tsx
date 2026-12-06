"use client"
import { useMemo, useState } from "react"
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, XAxis, YAxis } from "recharts"
import { hierarchy, cluster as d3cluster, type HierarchyPointNode } from "d3-hierarchy"
import { sankey, sankeyLinkHorizontal, type SankeyNode, type SankeyLink } from "d3-sankey"
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart"
import { Swatches } from "@/components/story"
import { ORBIT_CLUSTER, COUNTRY_CLUSTER, TYPE_COLOR, TYPE_ORDER, PK, GRAY, INCOME_ORDER } from "@/lib/colors"

const nf = (v: number) => (Math.abs(v) >= 1000 ? `${(v / 1000).toFixed(Math.abs(v) >= 10000 ? 0 : 1)}k` : `${v}`)

// ------------------------------------------------------------------ Orbit clusters (K-means)
export type OrbitClusters = {
  features: string[]; ks: number[]; inertia: number[]; silhouette: number[]; k: number; n: number
  profiles: { cluster: number; name: string; n: number; share: number; median_alt_km: number; median_incl: number; types: Record<string, number> }[]
  points: { alt: number; incl: number; c: number; t: string }[]
}

/** Altitude (log) against inclination, coloured by K-means cluster. Hover a legend item to isolate one neighbourhood. */
export function OrbitClusterScatter({ d }: { d: OrbitClusters }) {
  const [hv, setHv] = useState<number | null>(null)
  const W = 720, H = 380, L = 48, R = 16, T = 12, B = 40
  const lo = Math.log10(150), hi = Math.log10(50000)
  const yMax = Math.ceil(Math.max(...d.points.map((p) => p.incl)) / 20) * 20
  const x = (a: number) => L + ((Math.log10(Math.max(150, a)) - lo) / (hi - lo)) * (W - L - R)
  const y = (i: number) => T + (1 - i / yMax) * (H - T - B)
  const ticks = [200, 500, 1000, 2000, 5000, 20000, 36000]
  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        {d.profiles.map((p) => (
          <button key={p.cluster} type="button" onMouseEnter={() => setHv(p.cluster)} onMouseLeave={() => setHv(null)} onFocus={() => setHv(p.cluster)} onBlur={() => setHv(null)}
            className={`flex items-center gap-2 rounded-md border px-2.5 py-1.5 text-left text-xs transition ${hv != null && hv !== p.cluster ? "opacity-40" : ""}`}>
            <span className="inline-block size-3 rounded-full" style={{ background: ORBIT_CLUSTER[p.cluster] }} />
            <span><span className="font-medium">{p.name}</span><span className="block text-muted-foreground tabular-nums">{Math.round(p.share * 100)}% · about {p.median_alt_km.toLocaleString()} km · {p.median_incl}°</span></span>
          </button>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Orbital neighbourhoods found by K-means">
        {ticks.map((t) => <g key={t}><line x1={x(t)} x2={x(t)} y1={T} y2={H - B} stroke="#eef0f3" /><text x={x(t)} y={H - B + 16} textAnchor="middle" fontSize={11} fill="#6b7280">{t.toLocaleString()}</text></g>)}
        {Array.from({ length: yMax / 20 + 1 }, (_, k) => k * 20).map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#eef0f3" /><text x={L - 8} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#6b7280">{t}°</text></g>)}
        <text x={(L + W - R) / 2} y={H - 4} textAnchor="middle" fontSize={11} fill="#6b7280">Mean altitude, km (log scale)</text>
        <text transform={`translate(12,${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" fontSize={11} fill="#6b7280">Inclination</text>
        {d.points.map((p, k) => (
          <circle key={k} cx={x(p.alt)} cy={y(p.incl)} r={2.2} fill={ORBIT_CLUSTER[p.c]} opacity={hv == null ? 0.65 : hv === p.c ? 0.9 : 0.06} />
        ))}
      </svg>
      <p className="text-xs text-muted-foreground">{d.points.length.toLocaleString()} of the {d.n.toLocaleString()} sampled objects are drawn. Features: {d.features.join(", ")}, each standardised.</p>
    </div>
  )
}

/** What lives in each neighbourhood: stacked horizontal bars by object type. */
export function ClusterTypeBars({ d }: { d: OrbitClusters }) {
  const rows = d.profiles.map((p) => ({ name: p.name, ...p.types }))
  const cfg = Object.fromEntries(TYPE_ORDER.map((t) => [t, { label: t, color: TYPE_COLOR[t] }])) satisfies ChartConfig
  return (
    <div className="grid gap-3">
      <Swatches items={TYPE_ORDER.map((t) => ({ label: t, color: TYPE_COLOR[t] }))} />
      <ChartContainer config={cfg} className="aspect-auto h-64 w-full">
        <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 24 }}>
          <XAxis type="number" tickFormatter={nf} tickLine={false} axisLine={false} />
          <YAxis type="category" dataKey="name" width={210} tickLine={false} axisLine={false} interval={0} fontSize={12} />
          <ChartTooltip content={<ChartTooltipContent />} />
          {TYPE_ORDER.map((t, i) => <Bar key={t} dataKey={t} stackId="a" fill={TYPE_COLOR[t]} barSize={22} radius={i === TYPE_ORDER.length - 1 ? [0, 3, 3, 0] : 0} />)}
        </BarChart>
      </ChartContainer>
    </div>
  )
}

/** Elbow and silhouette side by side (two charts, never one dual axis), with the chosen k marked. */
export function ChooseK({ ks, inertia, silhouette, k, what }: { ks: number[]; inertia?: number[]; silhouette: number[]; k: number; what: string }) {
  const rows = ks.map((kk, j) => ({ k: kk, inertia: inertia?.[j], silhouette: silhouette[j] }))
  const panel = (key: "inertia" | "silhouette", label: string, color: string) => (
    <div className="min-w-0">
      <div className="mb-1 text-xs font-medium">{label}</div>
      <ChartContainer config={{ [key]: { label, color } }} className="aspect-auto h-52 w-full">
        <LineChart data={rows} margin={{ left: 0, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis dataKey="k" tickLine={false} axisLine={false} />
          <YAxis tickLine={false} axisLine={false} width={44} tickFormatter={(v) => (key === "inertia" ? nf(v) : Number(v).toFixed(2))} domain={key === "silhouette" ? [0, "auto"] : [0, "auto"]} />
          <ReferenceLine x={k} stroke="#0f172a" strokeDasharray="3 3" label={{ value: `k = ${k}`, position: "insideTopRight", fontSize: 11 }} />
          <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, p) => `k = ${p?.[0]?.payload?.k}`} />} />
          <Line dataKey={key} stroke={color} strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ChartContainer>
    </div>
  )
  return (
    <div className="grid gap-3">
      <div className={`grid gap-4 ${inertia ? "md:grid-cols-2" : ""}`}>
        {inertia && panel("inertia", `Elbow: within cluster sum of squares (${what})`, "#475569")}
        {panel("silhouette", `Silhouette score (${what}, higher is better)`, "#0f172a")}
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ PCA biplot
export type Pca = { features: string[]; explained_variance: number[]; loadings: number[][]; points: { x: number; y: number; c: number }[] }
/** Objects in principal component space, coloured by K-means cluster, with feature loadings as arrows. */
export function PcaBiplot({ p, names }: { p: Pca; names: string[] }) {
  const W = 640, H = 400, M = 40
  const xs = p.points.map((d) => d.x), ys = p.points.map((d) => d.y)
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const x = (v: number) => M + ((v - x0) / (x1 - x0)) * (W - 2 * M)
  const y = (v: number) => H - M - ((v - y0) / (y1 - y0)) * (H - 2 * M)
  const scale = Math.min(x1 - x0, y1 - y0) * 0.45
  const [ev1, ev2] = p.explained_variance
  return (
    <div className="grid gap-3">
      <Swatches items={names.map((n, i) => ({ label: n, color: ORBIT_CLUSTER[i] }))} />
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="PCA biplot">
        <line x1={x(0)} x2={x(0)} y1={M / 2} y2={H - M} stroke="#e5e7eb" /><line x1={M} x2={W - M / 2} y1={y(0)} y2={y(0)} stroke="#e5e7eb" />
        {p.points.map((d, k) => <circle key={k} cx={x(d.x)} cy={y(d.y)} r={2} fill={ORBIT_CLUSTER[d.c]} opacity={0.55} />)}
        <defs><marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0L10,5L0,10z" fill="#0f172a" /></marker></defs>
        {p.features.map((f, i) => {
          const [lx, ly] = p.loadings[i]
          const ex = x(lx * scale), ey = y(ly * scale)
          return <g key={f}><line x1={x(0)} y1={y(0)} x2={ex} y2={ey} stroke="#0f172a" strokeWidth={1.5} markerEnd="url(#arr)" />
            <text x={ex + (lx >= 0 ? 4 : -4)} y={ey + (ly >= 0 ? -4 : 12)} textAnchor={lx >= 0 ? "start" : "end"} fontSize={11} fill="#0f172a">{f}</text></g>
        })}
        <text x={W / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="#6b7280">PC1 ({(ev1 * 100).toFixed(1)}% of variance)</text>
        <text transform={`translate(12,${H / 2}) rotate(-90)`} textAnchor="middle" fontSize={11} fill="#6b7280">PC2 ({(ev2 * 100).toFixed(1)}%)</text>
      </svg>
      <div className="text-xs text-muted-foreground">
        Explained variance: {p.explained_variance.map((v, i) => `PC${i + 1} ${(v * 100).toFixed(1)}%`).join(" · ")}. Two components keep {((ev1 + ev2) * 100).toFixed(0)}% of the information in five features.
      </div>
    </div>
  )
}

// ------------------------------------------------------------------ Country clusters (Ward)
type TreeNode = { height: number; children?: TreeNode[]; size?: number; cluster?: number; label?: string; examples?: string[]; has_pak?: boolean }
export type CountryClusters = {
  features: string[]; method: string; silhouette: Record<string, number>; k: number; cut_height: number; max_height: number; tree: TreeNode
  profiles: { cluster: number; name: string; n: number; median_online: number; median_income: number; median_landings: number; median_satellites: number; share_with_satellites: number; members: string[] }[]
  ari_vs_income: number; crosstab: Record<string, Record<string, number>>; pakistan_cluster: number | null
  points: { iso3: string; country: string; c: number; online: number; sats: number; income: string }[]
}

/** Truncated dendrogram: the top merges, each leaf a group of countries. Hover a leaf to see who is in it. */
export function CountryDendrogram({ d }: { d: CountryClusters }) {
  const [hv, setHv] = useState<TreeNode | null>(null)
  const W = 760, H = 340, top = 16, bottom = 76, left = 36
  const { links, leaves } = useMemo(() => {
    const root = hierarchy(d.tree)
    d3cluster<TreeNode>().size([W - left - 16, 1]).separation(() => 1)(root)
    return { links: root.links() as { source: HierarchyPointNode<TreeNode>; target: HierarchyPointNode<TreeNode> }[], leaves: root.leaves() as HierarchyPointNode<TreeNode>[] }
  }, [d.tree])
  const y = (h: number) => top + (1 - h / d.max_height) * (H - top - bottom)
  const colorOf = (n: HierarchyPointNode<TreeNode>): string => {
    const cs = new Set(n.leaves().map((l) => l.data.cluster))
    return cs.size === 1 && n.data.height <= d.cut_height ? COUNTRY_CLUSTER[[...cs][0] ?? 0] : GRAY
  }
  const pakLeaf = leaves.find((l) => l.data.has_pak)
  return (
    <div className="grid gap-2">
      <div className="min-h-10 text-xs text-muted-foreground">
        {hv ? <><span className="font-medium text-foreground">{hv.size} {hv.size === 1 ? "country" : "countries"}</span> in group &ldquo;{d.profiles[hv.cluster ?? 0]?.name}&rdquo;: {hv.examples?.join(", ")}{(hv.size ?? 0) > 6 ? "…" : ""}</>
          : `Hover a leaf. Each leaf is a set of very similar countries; the dashed line cuts the tree into ${d.k} groups (best silhouette).`}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Dendrogram of countries">
        <g transform={`translate(${left},0)`}>
          {links.map((l, i) => (
            <path key={i} fill="none" stroke={colorOf(l.target)} strokeWidth={2}
              d={`M${l.target.x},${y(l.target.data.height)}V${y(l.source.data.height)}H${l.source.x}`} />
          ))}
          <line x1={0} x2={W - left - 16} y1={y(d.cut_height)} y2={y(d.cut_height)} stroke="#0f172a" strokeDasharray="4 4" />
          <text x={W - left - 16} y={y(d.cut_height) - 4} textAnchor="end" fontSize={11} fill="#0f172a">cut: {d.k} groups</text>
          {leaves.map((lf, i) => (
            <g key={i} transform={`translate(${lf.x},${H - bottom})`} onMouseEnter={() => setHv(lf.data)} onMouseLeave={() => setHv(null)} className="cursor-default">
              <rect x={-10} y={-6} width={20} height={bottom} fill="transparent" />
              <circle r={Math.min(9, 3 + Math.sqrt(lf.data.size ?? 1))} fill={COUNTRY_CLUSTER[lf.data.cluster ?? 0]} stroke={lf.data.has_pak ? PK : "#fff"} strokeWidth={lf.data.has_pak ? 3 : 1} />
              <text transform="translate(0,16) rotate(50)" fontSize={10} fill={lf.data.has_pak ? PK : "#6b7280"} fontWeight={lf.data.has_pak ? 600 : 400}>
                {lf.data.has_pak ? "Pakistan" : lf.data.size === 1 ? lf.data.label : `${lf.data.size}`}
              </text>
            </g>
          ))}
        </g>
      </svg>
      {pakLeaf && <div className="text-xs text-muted-foreground">Pakistan&apos;s leaf ({pakLeaf.data.size} countries) includes {pakLeaf.data.examples?.slice(0, 5).join(", ")}.</div>}
    </div>
  )
}

/** One card per data driven group: its typical values, and Pakistan's group outlined. */
export function CountryClusterCards({ d }: { d: CountryClusters }) {
  return (
    <div className="grid gap-3 md:grid-cols-3">
      {d.profiles.map((p) => {
        const pak = p.cluster === d.pakistan_cluster
        return (
          <div key={p.cluster} className="rounded-lg border p-4" style={pak ? { borderColor: PK, borderWidth: 2 } : undefined}>
            <div className="flex items-center gap-2"><span className="size-3 rounded-full" style={{ background: COUNTRY_CLUSTER[p.cluster] }} /><span className="font-medium">{p.name}</span></div>
            <div className="mt-1 text-xs text-muted-foreground">{p.n} countries{pak ? " · Pakistan is here" : ""}</div>
            <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1 text-sm tabular-nums">
              <dt className="text-muted-foreground">Median online</dt><dd className="text-right font-medium">{p.median_online}%</dd>
              <dt className="text-muted-foreground">Median satellites</dt><dd className="text-right font-medium">{p.median_satellites}</dd>
              <dt className="text-muted-foreground">Own any satellite</dt><dd className="text-right font-medium">{Math.round(p.share_with_satellites * 100)}%</dd>
              <dt className="text-muted-foreground">Median landings</dt><dd className="text-right font-medium">{p.median_landings}</dd>
            </dl>
            <div className="mt-3 text-xs text-muted-foreground">e.g. {p.members.slice(0, 6).join(", ")}</div>
          </div>
        )
      })}
    </div>
  )
}

/** Countries on satellites (log) and % online, coloured by cluster, with Pakistan ringed. Custom SVG so every country is a dot. */
export function CountryClusterScatter({ d }: { d: CountryClusters }) {
  const [hv, setHv] = useState<string | null>(null)
  const W = 640, H = 320, L = 44, R = 12, T = 10, B = 36
  const x = (s: number) => L + (Math.log10(1 + s) / Math.log10(30001)) * (W - L - R)
  const y = (v: number) => T + (1 - v / 100) * (H - T - B)
  const hp = d.points.find((p) => p.iso3 === hv)
  return (
    <div className="grid gap-2">
      <div className="min-h-5 text-xs text-muted-foreground">{hp ? <><span className="font-medium text-foreground">{hp.country}</span>: {hp.online.toFixed(0)}% online · {hp.sats} satellites · {d.profiles[hp.c].name}</> : "Hover a dot."}</div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Countries coloured by cluster">
        {[0, 10, 100, 1000, 10000].map((t) => <g key={t}><line x1={x(t)} x2={x(t)} y1={T} y2={H - B} stroke="#eef0f3" /><text x={x(t)} y={H - B + 14} textAnchor="middle" fontSize={11} fill="#6b7280">{nf(t)}</text></g>)}
        {[0, 25, 50, 75, 100].map((t) => <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#eef0f3" /><text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize={11} fill="#6b7280">{t}%</text></g>)}
        <text x={(L + W) / 2} y={H - 4} textAnchor="middle" fontSize={11} fill="#6b7280">Satellites ever launched (log scale)</text>
        {d.points.filter((p) => p.iso3 !== "PAK").map((p) => (
          <circle key={p.iso3} cx={x(p.sats)} cy={y(p.online)} r={4} fill={COUNTRY_CLUSTER[p.c]} stroke="#fff" strokeWidth={0.5}
            opacity={hv && hv !== p.iso3 ? 0.5 : 0.95} onMouseEnter={() => setHv(p.iso3)} onMouseLeave={() => setHv(null)} />
        ))}
        {d.points.filter((p) => p.iso3 === "PAK").map((p) => (
          <g key="pak" onMouseEnter={() => setHv(p.iso3)} onMouseLeave={() => setHv(null)}>
            <circle cx={x(p.sats)} cy={y(p.online)} r={7} fill="#fff" stroke={PK} strokeWidth={3} />
            <text x={x(p.sats) + 10} y={y(p.online) + 4} fontSize={11} fontWeight={600} fill={PK}>Pakistan</text>
          </g>
        ))}
      </svg>
    </div>
  )
}

/** Do the data driven groups match World Bank income groups? Crosstab as a heatmap (lightness = count) plus the adjusted Rand index. */
export function ClusterIncomeCrosstab({ d }: { d: CountryClusters }) {
  const max = Math.max(...Object.values(d.crosstab).flatMap((r) => Object.values(r)))
  return (
    <div className="grid gap-2">
      <div className="overflow-x-auto">
        <table className="text-xs tabular-nums border-separate" style={{ borderSpacing: 3 }}>
          <thead><tr><th />{INCOME_ORDER.map((g) => <th key={g} className="px-1 pb-1 text-left font-normal text-muted-foreground">{g}</th>)}</tr></thead>
          <tbody>{d.profiles.map((p) => (
            <tr key={p.name}><th className="pr-2 text-right font-normal whitespace-nowrap">{p.name}</th>
              {INCOME_ORDER.map((g) => {
                const v = d.crosstab[p.name]?.[g] ?? 0, a = v / max
                return <td key={g} className="h-9 w-24 rounded text-center" style={{ background: `rgba(21,128,61,${0.08 + a * 0.85})`, color: a > 0.5 ? "#fff" : "#111827" }}>{v}</td>
              })}
            </tr>))}</tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">Adjusted Rand index between clusters and income groups: {d.ari_vs_income} (1 would mean identical groupings, 0 means no better than chance).
        The clusters cut across income: they split mostly on whether a country is online and whether it owns satellites.</p>
    </div>
  )
}

// ------------------------------------------------------------------ Sankey
type SLink = { source: string; target: string; value: number }
/** Where each type of object sits: type -> orbit zone -> altitude band. Link width encodes the number of objects. */
export function OrbitSankey({ links, note }: { links: SLink[]; note?: string }) {
  const [hv, setHv] = useState<string | null>(null)
  const W = 760, H = 380
  const graph = useMemo(() => {
    const names = [...new Set(links.flatMap((l) => [l.source, l.target]))]
    const ZONE_NAME: Record<string, string> = { LEO: "Low orbit (LEO)", MEO: "Medium orbit (MEO)", GEO: "Geostationary (GEO)", HEO: "Highly elliptical (HEO)" }
    const nodes = names.map((n) => ({ id: n, label: ZONE_NAME[n] ?? n }))
    const gen = sankey<{ id: string; label: string }, { value: number }>().nodeId((n) => n.id).nodeWidth(12).nodePadding(14).extent([[150, 10], [W - 150, H - 10]])
    return gen({ nodes: nodes.map((n) => ({ ...n })), links: links.map((l) => ({ ...l })) as never })
  }, [links])
  type N = SankeyNode<{ id: string; label: string }, { value: number }>
  type Lk = SankeyLink<{ id: string; label: string }, { value: number }>
  const colorOf = (n: N) => TYPE_COLOR[n.id] ?? "#64748b"
  const linkColor = (l: Lk) => TYPE_COLOR[(l.source as N).id] ?? "#94a3b8"
  const touches = (l: Lk) => !hv || (l.source as N).id === hv || (l.target as N).id === hv
  return (
    <div className="grid gap-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Sankey from object type to orbit zone to altitude band">
        {graph.links.map((l, i) => (
          <path key={i} d={sankeyLinkHorizontal()(l) ?? undefined} fill="none" stroke={linkColor(l)} strokeWidth={Math.max(1, l.width ?? 1)}
            strokeOpacity={touches(l) ? 0.45 : 0.06}>
            <title>{`${(l.source as N).label} → ${(l.target as N).label}: ${l.value.toLocaleString()} objects`}</title>
          </path>
        ))}
        {graph.nodes.map((n) => {
          const leftSide = (n.depth ?? 0) === 0, rightSide = !n.sourceLinks?.length
          return (
            <g key={n.id} onMouseEnter={() => setHv(n.id)} onMouseLeave={() => setHv(null)} className="cursor-default">
              <rect x={n.x0} y={n.y0} width={(n.x1 ?? 0) - (n.x0 ?? 0)} height={Math.max(1, (n.y1 ?? 0) - (n.y0 ?? 0))} fill={colorOf(n)} rx={2} />
              <text x={leftSide ? (n.x0 ?? 0) - 6 : rightSide ? (n.x1 ?? 0) + 6 : (n.x1 ?? 0) + 6} y={((n.y0 ?? 0) + (n.y1 ?? 0)) / 2 + 4}
                textAnchor={leftSide ? "end" : "start"} fontSize={11} fill="#111827">
                {n.label} <tspan fill="#6b7280">{(n.value ?? 0).toLocaleString()}</tspan>
              </text>
            </g>
          )
        })}
      </svg>
      <p className="text-xs text-muted-foreground">Hover a node to follow its flows. {note}</p>
    </div>
  )
}

// ------------------------------------------------------------------ Outliers
export type Outliers = {
  altitude: { type: string; n: number; min: number; q1: number; median: number; q3: number; max: number; fence_low: number; fence_high: number; iqr_outliers: number; z_outliers: number; geo_objects: number; outlier_sample: number[] }[]
  internet: { n: number; q1: number; median: number; q3: number; fence_low: number; iqr_outliers: number; z_outliers: number }; decision: string
}
/** Box plots of altitude by type on a log axis: box = middle half, whiskers = 1.5 IQR fences, dots = flagged outliers. */
export function OutlierBoxes({ o }: { o: Outliers }) {
  const W = 720, rowH = 54, L = 110, R = 20, T = 24
  const H = T + o.altitude.length * rowH + 30
  const lo = Math.log10(150), hi = Math.log10(60000)
  const x = (v: number) => L + ((Math.log10(Math.max(150, v)) - lo) / (hi - lo)) * (W - L - R)
  return (
    <div className="grid gap-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Altitude box plots by object type">
        {[200, 500, 1000, 2000, 5000, 20000, 36000].map((t) => <g key={t}><line x1={x(t)} x2={x(t)} y1={T - 8} y2={H - 26} stroke="#eef0f3" /><text x={x(t)} y={H - 10} textAnchor="middle" fontSize={11} fill="#6b7280">{t.toLocaleString()} km</text></g>)}
        {o.altitude.map((b, k) => {
          const cy = T + k * rowH + rowH / 2, c = TYPE_COLOR[b.type] ?? GRAY
          return (
            <g key={b.type}>
              <text x={L - 10} y={cy + 4} textAnchor="end" fontSize={12} fill="#111827">{b.type}</text>
              <line x1={x(b.fence_low)} x2={x(Math.min(b.fence_high, b.max))} y1={cy} y2={cy} stroke="#334155" />
              <line x1={x(b.fence_low)} x2={x(b.fence_low)} y1={cy - 7} y2={cy + 7} stroke="#334155" />
              <line x1={x(Math.min(b.fence_high, b.max))} x2={x(Math.min(b.fence_high, b.max))} y1={cy - 7} y2={cy + 7} stroke="#334155" />
              <rect x={x(b.q1)} y={cy - 12} width={Math.max(2, x(b.q3) - x(b.q1))} height={24} fill={c} fillOpacity={0.3} stroke={c} />
              <line x1={x(b.median)} x2={x(b.median)} y1={cy - 12} y2={cy + 12} stroke="#0f172a" strokeWidth={2.5} />
              {b.outlier_sample.map((v, j) => <circle key={j} cx={x(v)} cy={cy + ((j % 5) - 2) * 3} r={2.2} fill="none" stroke={c} />)}
            </g>
          )
        })}
      </svg>
      <div className="overflow-x-auto">
        <table className="w-full text-xs tabular-nums">
          <thead className="text-left text-muted-foreground"><tr><th className="py-1 pr-3 font-medium">Type</th><th className="pr-3 font-medium">Objects</th><th className="pr-3 font-medium">IQR outliers</th><th className="pr-3 font-medium">|z| above 3</th><th className="pr-3 font-medium">Of which above 30,000 km</th><th className="font-medium">Decision</th></tr></thead>
          <tbody>{o.altitude.map((b) => (
            <tr key={b.type} className="border-t"><td className="py-1 pr-3">{b.type}</td><td className="pr-3">{b.n.toLocaleString()}</td><td className="pr-3">{b.iqr_outliers.toLocaleString()}</td><td className="pr-3">{b.z_outliers.toLocaleString()}</td><td className="pr-3">{b.geo_objects.toLocaleString()}</td><td>Kept: real high orbits</td></tr>
          ))}
            <tr className="border-t"><td className="py-1 pr-3">Internet use %</td><td className="pr-3">{o.internet.n}</td><td className="pr-3">{o.internet.iqr_outliers}</td><td className="pr-3">{o.internet.z_outliers}</td><td className="pr-3">n/a</td><td>No statistical outliers; stale values fixed separately</td></tr>
          </tbody>
        </table>
      </div>
      <p className="text-xs text-muted-foreground">{o.decision}</p>
    </div>
  )
}

// ------------------------------------------------------------------ Pakistan's own satellites
export type PkSats = {
  satellites: { name: string; norad: number; launch_year: number; intl_id: string; alt_km: number; incl: number; orbit: string; over_pakistan_24h: boolean }[]
  payloads_in_orbit: number; payloads_ever: number
  crossing_24h: { total: number; active_total: number; by_constellation: { constellation: string; satellites: number }[] }
}
/** A launch timeline: x = launch year, two altitude lanes (low orbit, geostationary). Each Pakistani satellite is a labelled dot. */
export function PakistanTimeline({ p }: { p: PkSats }) {
  const W = 720, H = 220, L = 120, R = 30
  const y0 = 2017, y1 = 2027
  const x = (yr: number) => L + ((yr - y0) / (y1 - y0)) * (W - L - R)
  const lanes = [{ key: "geo", label: "Geostationary", sub: "about 35,800 km", y: 60 }, { key: "leo", label: "Low orbit", sub: "500 to 650 km", y: 160 }]
  const byLane = (s: PkSats["satellites"][number]) => (s.alt_km > 30000 ? lanes[0] : lanes[1])
  const placed = p.satellites.map((s, i) => {
    const same = p.satellites.slice(0, i).filter((t) => t.launch_year === s.launch_year && byLane(t) === byLane(s)).length
    return { s, cx: x(s.launch_year + 0.5), cy: byLane(s).y, off: same }
  })
  return (
    <div className="grid gap-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Pakistan's active satellites by launch year and orbit">
        {Array.from({ length: y1 - y0 + 1 }, (_, k) => y0 + k).map((yr) => <g key={yr}><line x1={x(yr)} x2={x(yr)} y1={24} y2={H - 26} stroke="#eef0f3" /><text x={x(yr)} y={H - 8} textAnchor="middle" fontSize={11} fill="#6b7280">{yr}</text></g>)}
        {lanes.map((l) => <g key={l.key}><line x1={L} x2={W - R} y1={l.y} y2={l.y} stroke="#cbd5e1" strokeDasharray="2 4" />
          <text x={L - 10} y={l.y} textAnchor="end" fontSize={12} fill="#111827">{l.label}</text>
          <text x={L - 10} y={l.y + 14} textAnchor="end" fontSize={10} fill="#6b7280">{l.sub}</text></g>)}
        {placed.map(({ s, cx, cy, off }) => (
          <g key={s.norad}>
            <circle cx={cx} cy={cy} r={8} fill={PK} stroke="#fff" strokeWidth={2}><title>{`${s.name} · launched ${s.launch_year} · ${s.alt_km.toLocaleString()} km · ${s.incl}°`}</title></circle>
            <text x={cx} y={cy - 14 - off * 14} textAnchor="middle" fontSize={11} fontWeight={600} fill="#111827">{s.name}</text>
          </g>
        ))}
      </svg>
      <div className="overflow-x-auto">
        <table className="w-full text-xs tabular-nums">
          <thead className="text-left text-muted-foreground"><tr><th className="py-1 pr-3 font-medium">Satellite</th><th className="pr-3 font-medium">Launched</th><th className="pr-3 font-medium">Altitude</th><th className="pr-3 font-medium">Inclination</th><th className="pr-3 font-medium">Orbit</th><th className="font-medium">Over Pakistan in 24 h</th></tr></thead>
          <tbody>{p.satellites.map((s) => (
            <tr key={s.norad} className="border-t"><td className="py-1 pr-3 font-medium">{s.name}</td><td className="pr-3">{s.intl_id}</td><td className="pr-3">{s.alt_km.toLocaleString()} km</td><td className="pr-3">{s.incl}°</td><td className="pr-3">{s.orbit}</td><td>{s.over_pakistan_24h ? "Yes" : "No"}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  )
}
