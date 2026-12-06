"use client"
import { useState } from "react"

const PRETTY: Record<string, string> = { APOGEE: "Apogee", PERIGEE: "Perigee", PERIOD: "Period", INCLINATION: "Inclination",
  eccentricity: "Eccentricity", mean_alt_km: "Mean altitude", launch_year: "Launch year" }
/** Pearson correlation matrix: diverging red–gray–blue; hover a cell to read the pair. */
export function CorrelationHeatmap({ features, r }: { features: string[]; r: number[][] }) {
  const [hv, setHv] = useState<[number, number] | null>(null)
  const color = (v: number) => {
    const a = Math.min(1, Math.abs(v)), [r1, g1, b1] = v >= 0 ? [37, 125, 224] : [236, 70, 71], [r0, g0, b0] = [239, 239, 239]
    return `rgb(${Math.round(r0 + (r1 - r0) * a)},${Math.round(g0 + (g1 - g0) * a)},${Math.round(b0 + (b1 - b0) * a)})`
  }
  const name = (f: string) => PRETTY[f] ?? f
  const desc = hv ? (() => { const v = r[hv[0]][hv[1]], a = Math.abs(v)
    const s = a >= 0.8 ? "very strong" : a >= 0.5 ? "strong" : a >= 0.3 ? "moderate" : a >= 0.1 ? "weak" : "no"
    return `${name(features[hv[0]])} × ${name(features[hv[1]])}: r = ${v.toFixed(2)}, ${s} ${a >= 0.1 ? (v > 0 ? "positive" : "negative") + " " : ""}relationship` })() : "Hover a cell to read the pair."
  return (
    <div className="grid gap-2">
      <div className="overflow-x-auto">
        <table className="text-xs tabular-nums border-separate" style={{ borderSpacing: 2 }} onMouseLeave={() => setHv(null)}>
          <thead><tr><th />{features.map((f, j) => <th key={f} className={`px-1 pb-1 align-bottom font-normal ${hv?.[1] === j ? "text-foreground" : "text-muted-foreground"}`}>{name(f)}</th>)}</tr></thead>
          <tbody>{features.map((f, i) => (
            <tr key={f}><th className={`pr-2 text-right font-normal whitespace-nowrap ${hv?.[0] === i ? "text-foreground" : "text-muted-foreground"}`}>{name(f)}</th>
              {r[i].map((v, j) => {
                const dim = hv && hv[0] !== i && hv[1] !== j
                return <td key={j} onMouseEnter={() => setHv([i, j])}
                  className="h-10 w-14 cursor-default rounded text-center transition-opacity"
                  style={{ background: color(v), color: Math.abs(v) > 0.55 ? "#fff" : "#191919", opacity: dim ? 0.35 : 1 }}>{v.toFixed(2)}</td>
              })}
            </tr>))}</tbody>
        </table>
      </div>
      <div className="text-xs text-muted-foreground min-h-4">{desc}</div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground">
        <span>−1</span><span className="h-2 w-40 rounded" style={{ background: "linear-gradient(90deg,#ec4647,#efefef,#257de0)" }} /><span>+1</span>
      </div>
    </div>
  )
}
