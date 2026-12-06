import Link from "next/link"
import { loadData } from "@/lib/data"
import { fmt } from "@/components/blocks"
import { ChapterHero, ChapterEnd } from "@/components/story"
import { PK, SERIES, TYPE_COLOR } from "@/lib/colors"
import { cn } from "@/lib/utils"

type Kpis = { as_of: string; objects_in_orbit: number; payloads_in_orbit: number; debris_in_orbit: number; starlink_in_orbit: number; "starlink_share_of_payloads_%": number }
type Al = { year: number; al2o3_mid_t: number; payload_reentries: number }
type Hourly = { overhead: number }
type Wealth = { overall: { spearman: number }; groups: { income: string; spearman: number }[]; pakistan?: { income: string; internet_pct: number; payloads_ever: number; peer_median_internet: number } }
type Scen = { assumptions: { start_stock: number }; scenarios: { key: string; mid: number[] }[] }
type Climate = { "capacity_reduction_2100_%": { low: number; high: number } }

const HREF = "/verdict"

function Spark({ values, color }: { values: number[]; color: string }) {
  const W = 120, H = 32, max = Math.max(...values), min = Math.min(...values, 0)
  const pts = values.map((v, i) => `${(i / (values.length - 1)) * W},${H - ((v - min) / (max - min || 1)) * H}`).join(" ")
  return <svg viewBox={`0 0 ${W} ${H}`} className="h-8 w-28" aria-hidden><polyline points={pts} fill="none" stroke={color} strokeWidth={2} /></svg>
}

const STRENGTH: Record<string, string> = { Strong: "bg-emerald-100 text-emerald-800", Moderate: "bg-amber-100 text-amber-800", Context: "bg-slate-100 text-slate-700" }

export default async function Verdict() {
  const [k, al, pk, wealth, scen, climate, pop] = await Promise.all([loadData<Kpis>("kpis.json"), loadData<Al[]>("reentries_al2o3.json"),
    loadData<Hourly[]>("pakistan_overhead_hourly.json"), loadData<Wealth>("wealth_check.json"), loadData<Scen>("scenarios.json"),
    loadData<Climate>("climate_capacity.json"), loadData<{ year: number; total: number; Payload: number; Debris: number }[]>("population_by_year.json")])
  const [pks, cc, oc] = await Promise.all([
    loadData<{ payloads_ever: number; payloads_in_orbit: number; satellites: { name: string }[]; crossing_24h: { total: number } }>("pakistan_satellites.json"),
    loadData<{ pakistan_cluster: number | null; profiles: { name: string; median_online: number; n: number }[]; ari_vs_income: number }>("country_clusters.json"),
    loadData<{ k: number; profiles: { name: string; share: number; median_alt_km: number }[] }>("orbit_clusters.json")])
  const pkGroup = cc && cc.pakistan_cluster != null ? cc.profiles[cc.pakistan_cluster] : null
  const lowShare = oc ? Math.round(100 * oc.profiles.filter((p) => p.median_alt_km < 2000).reduce((t, p) => t + p.share, 0)) : null
  const year = Number(k?.as_of.slice(0, 4) ?? 9999)
  const full = al?.filter((r) => r.year < year) ?? []
  const last = full.at(-1)
  const avg = pk ? pk.reduce((s, r) => s + r.overhead, 0) / pk.length : null
  const pak = wealth?.pakistan
  const cur = scen?.scenarios.find((s) => s.key === "current")
  const c = climate?.["capacity_reduction_2100_%"]
  const recent = pop?.filter((p) => p.year >= 1990) ?? []

  const gets = [
    { n: k ? fmt(k.payloads_in_orbit) : "—", t: "working satellites for internet, navigation, weather and science", spark: recent.map((p) => p.Payload), color: TYPE_COLOR.Payload },
    { n: avg ? avg.toFixed(0) : "—", t: "satellites over Pakistan at any moment, day and night", color: PK },
    { n: k ? `${k["starlink_share_of_payloads_%"]}%` : "—", t: "of them run by one company, so the benefit is real but concentrated", color: SERIES[0] },
  ]
  const costs = [
    { n: k ? fmt(k.debris_in_orbit) : "—", t: "pieces of tracked debris still in orbit", spark: recent.map((p) => p.Debris), color: TYPE_COLOR.Debris },
    { n: cur && scen ? `${fmt(scen.assumptions.start_stock)} → ${fmt(Math.round(cur.mid.at(-1)! / 1000) * 1000)}` : "—", t: "objects in orbit today and by 2041 at today's launch pace", spark: recent.map((p) => p.total), color: "#334155" },
    { n: last ? `~${last.al2o3_mid_t.toFixed(0)} t` : "—", t: `aluminium oxide from re-entries in ${last?.year ?? ""}, rising every year`, spark: full.filter((r) => r.year >= 2005).map((r) => r.al2o3_mid_t), color: SERIES[3] },
    { n: c ? `${c.low} to ${c.high}%` : "—", t: "of safe low orbit capacity climate change could take by 2100 (MIT)", color: SERIES[7] },
  ]
  const answers = [
    { q: "Which satellites pass over Pakistan?", a: `About ${avg?.toFixed(0) ?? "—"} at any moment and ${pks ? fmt(pks.crossing_24h.total) : "—"} different ones in a day, mostly Starlink. Individual names on the globe.`, s: "Strong", where: "/connected" },
    { q: "Which satellites has Pakistan launched?", a: pks ? `${pks.payloads_ever} ever, ${pks.payloads_in_orbit} still in orbit; ${pks.satellites.length} in the active list (${pks.satellites.map((x) => x.name).join(", ")}).` : "—", s: "Strong", where: "/connected" },
    { q: "Do countries with more satellites have more people online?", a: `Only through wealth. ρ = ${wealth?.overall.spearman.toFixed(2) ?? "—"} overall, weaker inside every income group, and about zero for low income countries.`, s: "Moderate", where: "/connected" },
    { q: "Where does Pakistan fall when countries are clustered?", a: pkGroup ? `In the "${pkGroup.name.toLowerCase()}" group (median ${pkGroup.median_online}% online), at the top of it.` : "—", s: "Moderate", where: "/connected" },
    { q: "Cables or satellites?", a: "Cables carry about 99% of international traffic (cited). Our data shows landings matter less than income.", s: "Context", where: "/connected" },
    { q: "What is in orbit, and how has it grown?", a: `${k ? fmt(k.objects_in_orbit) : "—"} objects, only ${k ? Math.round((100 * k.payloads_in_orbit) / k.objects_in_orbit) : "—"}% working; growth since 2019 is unlike anything before.`, s: "Strong", where: "/crowded" },
    { q: "Does orbit have natural neighbourhoods?", a: oc ? `Yes: K-means finds ${oc.k}, and ${lowShare}% of objects sit in the two low orbit ones.` : "—", s: "Strong", where: "/crowded" },
    { q: "How might the population change in 15 years?", a: "Depends almost entirely on launch pace; scenarios range more than fivefold.", s: "Moderate", where: "/crowded" },
    { q: "How much aluminium oxide do re-entries release?", a: `Around ${last?.al2o3_mid_t.toFixed(0) ?? "—"} t in ${last?.year ?? "—"}, uncertain because mass is assumed.`, s: "Moderate", where: "/atmosphere" },
    { q: "How could climate change reduce safe capacity?", a: c ? `By ${c.low} to ${c.high}% in 200 to 1,000 km by 2100 under high emissions.` : "—", s: "Context", where: "/atmosphere" },
  ]
  return (
    <>
      <ChapterHero href={HREF} answer="The connection is real and always on, but it is owned by a few, it does not by itself close the digital divide, and its costs, in orbit and in the air, are growing faster than its benefits are spreading." />

      <section className="grid gap-6 lg:grid-cols-2">
        {[{ title: "What we get", items: gets, tone: "border-t-[#257de0]" }, { title: "What it costs", items: costs, tone: "border-t-[#ec4647]" }].map((col) => (
          <div key={col.title} className={cn("rounded-xl border border-t-4 bg-card p-5 shadow-sm", col.tone)}>
            <h2 className="text-lg font-semibold tracking-tight">{col.title}</h2>
            <ul className="mt-4 grid gap-4">
              {col.items.map((it) => (
                <li key={it.t} className="flex items-center gap-4">
                  <span className="h-10 w-1 shrink-0 rounded" style={{ background: it.color }} />
                  <div className="min-w-0 flex-1">
                    <div className="text-2xl font-semibold tabular-nums tracking-tight">{it.n}</div>
                    <div className="text-sm text-muted-foreground">{it.t}</div>
                  </div>
                  {"spark" in it && it.spark && it.spark.length > 1 && <Spark values={it.spark} color={it.color} />}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      {pak && (
        <section className="mt-10 rounded-xl border bg-card p-5 shadow-sm" style={{ borderLeft: `4px solid ${PK}` }}>
          <div className="text-xs font-medium uppercase tracking-wider" style={{ color: PK }}>What it means for Pakistan</div>
          <div className="mt-3 grid gap-6 md:grid-cols-3">
            <div><div className="text-2xl font-semibold tabular-nums">{pak.internet_pct}%</div><div className="text-sm text-muted-foreground">of Pakistanis are online, against a {pak.peer_median_internet}% median for {pak.income.toLowerCase()} countries</div></div>
            <div><div className="text-2xl font-semibold tabular-nums">{pak.payloads_ever}</div><div className="text-sm text-muted-foreground">satellites launched by Pakistan so far, which on their own have not moved it ahead of its peers</div></div>
            <div><div className="text-2xl font-semibold tabular-nums">{avg?.toFixed(0) ?? "—"}</div><div className="text-sm text-muted-foreground">satellites overhead at any moment, almost all foreign: the coverage is there, but it is bought, not owned</div></div>
          </div>
          {pkGroup && <p className="mt-4 text-sm text-muted-foreground">When the data groups countries by itself, Pakistan lands among the {pkGroup.name.toLowerCase()} ({pkGroup.n} countries, median {pkGroup.median_online}% online): at the top of that group, but not out of it.</p>}
          <p className="mt-3 text-sm">For Pakistan the lesson is that more people online will come from affordable access, cables and income growth rather than from owning satellites, while it shares the orbital and atmospheric costs created mostly by others.</p>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-lg font-semibold tracking-tight">Our questions, answered</h2>
        <p className="mt-1 text-sm text-muted-foreground">How strong is each answer? Strong: measured directly in our data. Moderate: measured, but with an important assumption or confounder. Context: from published research, not our data.</p>
        <div className="mt-4 overflow-x-auto rounded-xl border">
          <table className="w-full text-sm">
            <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
              <tr><th className="px-4 py-2 font-medium">Question</th><th className="px-4 py-2 font-medium">Answer</th><th className="px-4 py-2 font-medium">Evidence</th></tr>
            </thead>
            <tbody>
              {answers.map((r) => (
                <tr key={r.q} className="border-t align-top">
                  <td className="px-4 py-3"><Link href={r.where} className="font-medium hover:text-primary">{r.q}</Link></td>
                  <td className="px-4 py-3 text-muted-foreground">{r.a}</td>
                  <td className="px-4 py-3"><span className={cn("rounded-full px-2 py-0.5 text-xs font-medium", STRENGTH[r.s])}>{r.s}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mt-10 grid gap-4 md:grid-cols-2">
        <div className="rounded-xl bg-muted/60 p-5 text-sm">
          <div className="font-medium">What our data cannot tell us</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>How much traffic goes by cable versus satellite: no public dataset splits it.</li>
            <li>Satellite mass: SATCAT has none, so aluminium oxide uses assumed mass ranges.</li>
            <li>Cause and effect between satellites and internet use: correlation only, with income as the main confounder.</li>
            <li>The future: the 2041 numbers are scenarios built on stated assumptions.</li>
          </ul>
        </div>
        <div className="rounded-xl bg-muted/60 p-5 text-sm">
          <div className="font-medium">What we dropped or fixed, and why</div>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            <li>Launch day weather versus failure: failures per site are too few for a fair test, and the proposal&apos;s wording (satellites affecting weather) pointed the wrong way.</li>
            <li>Joining GCAT for real satellite masses: the catalogue was not reachable from our build environment, so mass stays an assumed range.</li>
            <li>Four stale World Bank values (0% online recorded in 1990 or 2004) were set to missing, see Methods M.3.</li>
          </ul>
        </div>
      </section>

      <ChapterEnd href={HREF} />
    </>
  )
}
