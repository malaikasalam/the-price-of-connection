import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { loadData } from "@/lib/data"
import { fmt } from "@/components/blocks"
import { FleetHero } from "@/components/fleet-story"
import { Swatches } from "@/components/story"
import { CHAPTERS } from "@/lib/story"
import { TYPE_COLOR, TYPE_ORDER, PK, GROUP_COLOR, ORBIT_CLUSTER, COUNTRY_CLUSTER } from "@/lib/colors"

type Kpis = { as_of: string; objects_catalogued: number; objects_in_orbit: number; payloads_in_orbit: number; debris_in_orbit: number;
  rocket_bodies_in_orbit: number; starlink_in_orbit: number; reentries_last_year: number; "starlink_share_of_payloads_%": number }
type Al = { year: number; al2o3_mid_t: number }

export default async function Prologue() {
  const [k, al] = await Promise.all([loadData<Kpis>("kpis.json"), loadData<Al[]>("reentries_al2o3.json")])
  const year = Number(k?.as_of.slice(0, 4) ?? 9999)
  const lastAl = al?.filter((r) => r.year < year).at(-1)
  const working = k ? Math.round((100 * k.payloads_in_orbit) / k.objects_in_orbit) : null
  const hooks = [
    { ch: CHAPTERS[1], n: k ? `${k["starlink_share_of_payloads_%"]}%` : "—", d: "of working satellites belong to one company. Yet owning satellites does not make a country more connected: wealth does." },
    { ch: CHAPTERS[2], n: k ? fmt(k.debris_in_orbit) : "—", d: "pieces of tracked debris share orbit with the satellites we rely on, and launches now add thousands of objects a year." },
    { ch: CHAPTERS[3], n: lastAl ? `~${lastAl.al2o3_mid_t.toFixed(0)} t` : "—", d: `of aluminium oxide from satellites burning up in ${lastAl?.year ?? ""}, about ten times more than in 2020.` },
  ]
  return (
    <>
      <section className="grid gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:items-center">
        <div>
          <div className="text-xs font-medium uppercase tracking-wider text-primary">Prologue · data as of {k?.as_of ?? "—"}</div>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">Look up.</h1>
          <p className="mt-4 text-lg text-muted-foreground">
            Right now {k ? fmt(k.objects_in_orbit) : "tens of thousands of"} human made objects are circling Earth. Only {working ?? "—"}% of them still work.
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            Press play on the globe: every dot is a satellite that is working today, appearing in the year it was launched. Most of them arrived in the last six years.
            Satellites give us internet, navigation and weather forecasts. This dashboard asks what that connection costs.
          </p>
          <Link href="/connected" className="mt-6 inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground hover:opacity-90">
            Start with Chapter 1 <ArrowRight className="size-4" />
          </Link>
        </div>
        <div className="min-w-0">
          <FleetHero />
          <Swatches className="mt-2" items={[...Object.entries(GROUP_COLOR).map(([label, color]) => ({ label, color })), { label: "Pakistan (outline)", color: PK, ring: true }]} />
        </div>
      </section>

      <section className="mt-16">
        <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">The story in three chapters</div>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight">First the benefit, then the two prices we pay for it</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {hooks.map((h) => (
            <li key={h.ch.href}>
              <Link href={h.ch.href} className="group flex h-full flex-col rounded-xl border bg-card p-5 shadow-sm transition hover:border-primary/40 hover:shadow-md">
                <div className="text-xs font-medium text-primary">{h.ch.kicker}</div>
                <div className="mt-1 font-medium">{h.ch.title}</div>
                <div className="mt-4 text-3xl font-semibold tabular-nums tracking-tight">{h.n}</div>
                <p className="mt-1 text-sm text-muted-foreground">{h.d}</p>
                <div className="mt-auto pt-4 text-xs text-muted-foreground">{h.ch.question}</div>
                <div className="mt-3 flex items-center gap-1 text-sm font-medium text-primary">Read <ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></div>
              </Link>
            </li>
          ))}
        </ol>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Link href="/verdict" className="rounded-xl border border-dashed p-4 text-sm transition hover:border-primary/40">
            <span className="font-medium">Epilogue: the price, added up.</span> <span className="text-muted-foreground">Benefit and cost side by side, and what it means for Pakistan.</span>
          </Link>
          <Link href="/methods" className="rounded-xl border border-dashed p-4 text-sm transition hover:border-primary/40">
            <span className="font-medium">Behind the charts.</span> <span className="text-muted-foreground">Data wrangling, reduction, and why every chart looks the way it does.</span>
          </Link>
        </div>
      </section>

      <section className="mt-16 rounded-xl border bg-card p-5 shadow-sm">
        <div className="text-sm font-medium">One colour code for the whole story</div>
        <p className="mt-1 text-sm text-muted-foreground">These colours mean the same thing on every page, so you only learn them once.</p>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div><div className="mb-1.5 text-xs font-medium text-muted-foreground">What an object is</div>
            <Swatches items={TYPE_ORDER.map((t) => ({ label: t, color: TYPE_COLOR[t] }))} /></div>
          <div><div className="mb-1.5 text-xs font-medium text-muted-foreground">Who runs it</div>
            <Swatches items={Object.entries(GROUP_COLOR).map(([label, color]) => ({ label, color }))} /></div>
          <div><div className="mb-1.5 text-xs font-medium text-muted-foreground">Our focus</div>
            <Swatches items={[{ label: "Pakistan, always", color: PK, ring: true }, { label: "Everyone else", color: "#a3a9b2" }]} /></div>
        </div>
        <div className="mt-4 grid gap-4 border-t pt-4 sm:grid-cols-2">
          <div><div className="mb-1.5 text-xs font-medium text-muted-foreground">Groups the data found (orbits, low to high)</div>
            <div className="flex gap-1">{ORBIT_CLUSTER.slice(0, 4).map((c) => <span key={c} className="h-3 w-10 rounded-sm" style={{ background: c }} />)}</div></div>
          <div><div className="mb-1.5 text-xs font-medium text-muted-foreground">Groups the data found (countries, least to most connected)</div>
            <div className="flex gap-1">{COUNTRY_CLUSTER.slice(0, 3).map((c) => <span key={c} className="h-3 w-10 rounded-sm" style={{ background: c }} />)}</div></div>
        </div>
      </section>
    </>
  )
}
