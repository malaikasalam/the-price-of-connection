import { loadData } from "@/lib/data"
import { MissingData, fmt } from "@/components/blocks"
import { LaunchSitesMap } from "@/components/lazy"
import { ViewTabs } from "@/components/view-tabs"
import { ReentriesColumns, LaunchOutcomeColumns } from "@/components/charts/time-charts"
import { Al2o3Band, CapacityBullet } from "@/components/charts/story-charts"
import { ChapterHero, Scene, Fact, ChapterEnd } from "@/components/story"
import { TYPE_COLOR, SERIES } from "@/lib/colors"

type ByType = { year: number; Payload: number; "Rocket body": number; Debris: number; Unknown: number; total: number }
type Al = { year: number; payload_reentries: number; starlink_reentries: number; al2o3_low_t: number; al2o3_mid_t: number; al2o3_high_t: number }
type Climate = { source: string; "capacity_reduction_2100_%": { low: number; high: number }; altitude_band_km: number[]; note: string }
type Site = { launches: number; failures: number }

const HREF = "/atmosphere"

export default async function Atmosphere() {
  const [k, re, al, sites, outcomes, climate] = await Promise.all([loadData<{ as_of: string }>("kpis.json"), loadData<ByType[]>("reentries_by_year.json"),
    loadData<Al[]>("reentries_al2o3.json"), loadData<Site[]>("launch_sites.json"), loadData<never[]>("launches_by_year_outcome.json"), loadData<Climate>("climate_capacity.json")])
  const year = Number(k?.as_of.slice(0, 4) ?? 9999)
  const last = al?.filter((r) => r.year < year).at(-1)
  const a2020 = al?.find((r) => r.year === 2020)
  const p2020 = re?.find((r) => r.year === 2020), pLast = re?.find((r) => r.year === last?.year)
  const mult = pLast && p2020 ? Math.round(pLast.Payload / p2020.Payload) : null
  const total = al?.reduce((s, r) => s + r.al2o3_mid_t, 0)
  const c = climate?.["capacity_reduction_2100_%"]
  const launches = sites?.reduce((s, x) => s + x.launches, 0)
  return (
    <>
      <ChapterHero href={HREF}
        subQuestions={[
          "How many satellites now fall back and burn up each year?",
          "Roughly how much aluminium oxide do those re-entries release, based on published research?",
          "How could climate change shrink the room in orbit?",
          "Where does the whole cycle start?",
        ]}
        answer={`Satellite re-entries grew about ${mult ?? "—"} times between 2020 and ${last?.year ?? "—"}, releasing an estimated ${last ? last.al2o3_mid_t.toFixed(0) : "—"} t of aluminium oxide in ${last?.year ?? "—"}. And the atmosphere pushes back: a warming climate leaves less safe room in orbit.`} />

      <Scene n="3.1" title={`Satellites burning up: about ${mult ?? "—"} times more in ${last?.year ?? "—"} than in 2020`}
        lead="Low satellites are built to fall back and burn when they retire. Mega constellations replace satellites every five years or so, so the re-entries rise with them."
        read="Stacked columns, one per year: height is the number of objects that re-entered, colour is the fixed type colour. Columns suit counts of separate events per year. Toggle Payload alone to see the satellites."
        sowhat={pLast ? `${fmt(pLast.Payload)} satellites burned up in ${pLast.year}, against ${fmt(p2020?.Payload ?? 0)} in 2020. Every one of them leaves its metal in the upper atmosphere.` : undefined}
        source="CelesTrak SATCAT decay dates (notebook 01); the latest year is the year to date"
        aside={<>
          <Fact value={pLast ? fmt(pLast.Payload) : "—"} label={`satellites re-entered in ${pLast?.year ?? ""}`} color={TYPE_COLOR.Payload} />
          <Fact value={last ? fmt(last.starlink_reentries) : "—"} label={`of them were Starlink`} color={SERIES[0]} />
        </>}>
        {re ? <ReentriesColumns data={re} /> : <MissingData notebook="notebook 01" />}
      </Scene>

      <Scene n="3.2" title={`Those re-entries left an estimated ${last ? last.al2o3_mid_t.toFixed(0) : "—"} t of aluminium oxide in ${last?.year ?? "—"}`}
        lead="A burning satellite turns part of its aluminium body into aluminium oxide particles high in the atmosphere, where they can affect the ozone layer and how heat is balanced. We multiply re-entered satellite mass by a published emission factor."
        read="Line with an uncertainty band: the line is the mid estimate, the band shows the low and high satellite mass assumptions. A band is used instead of error bars because the quantity is a continuous yearly series. Switch to Running total to see the accumulated amount."
        sowhat={last && a2020 ? `From ${a2020.al2o3_mid_t.toFixed(0)} t in 2020 to about ${last.al2o3_mid_t.toFixed(0)} t in ${last.year}: around ${Math.round(last.al2o3_mid_t / a2020.al2o3_mid_t)} times more, and about ${total?.toFixed(0)} t in total since 1990. This is an order of magnitude estimate, but the direction is clear.` : undefined}
        source="SATCAT decay dates × 0.12 kg Al₂O₃ per kg of satellite (Ferreira et al. 2024, AGU) × assumed mass ranges (notebook 03). SATCAT has no mass column, so mass is the main uncertainty."
        aside={<>
          <Fact value={last ? `${last.al2o3_low_t.toFixed(0)} to ${last.al2o3_high_t.toFixed(0)} t` : "—"} label={`range for ${last?.year ?? ""}`} color={SERIES[3]} />
          <Fact value={total ? `~${total.toFixed(0)} t` : "—"} label="mid estimate summed since 1990" />
        </>}>
        {al ? <Al2o3Band data={al} partialYear={year} /> : <MissingData notebook="notebook 03" />}
      </Scene>

      <Scene n="3.3" title={c ? `Climate change could cut safe room in low orbit by ${c.low} to ${c.high}% by 2100` : "Climate change shrinks the room in orbit"}
        lead="Greenhouse gases warm the air near the ground but cool and shrink the upper atmosphere. Thinner air means less drag, so dead satellites and debris stay up longer, and fewer satellites can fly safely."
        read="Bullet bar: the full bar is today's safe capacity in the 200 to 1,000 km band; the solid part survives even in the worst case, the striped part is the uncertain range. This is a published model result, shown as context, not something our data measures."
        sowhat="Chapter 2 showed orbit filling fast; this is the same story from the other side. The price is not only what we add to orbit, but the room the climate takes away."
        source={climate ? `${climate.source}. ${climate.note}.` : "MIT"}>
        {c ? <CapacityBullet low={c.low} high={c.high} /> : <MissingData notebook="notebook 03" />}
      </Scene>

      <Scene n="3.4" title="It all starts at a few launch pads"
        lead="Every object in this story left Earth from one of a small number of sites. Launches also got far more reliable."
        read="Map: bubble area (not radius) is proportional to the number of launches, so a bubble twice as big means twice as many. Columns: launches per year, split into success and failure."
        sowhat="Launching has become routine and reliable, which is exactly why the pace in Chapter 2 keeps rising."
        source="Kaggle, All Space Missions from 1957 (data ends in August 2020)"
        aside={<Fact value={launches ? fmt(launches) : "—"} label="launches from 1957 to 2020 at mapped sites" />}>
        <ViewTabs tabs={[
          { value: "map", label: "Launch sites", content: sites ? <LaunchSitesMap sites={sites as never} /> : <MissingData notebook="notebook 03" /> },
          { value: "outcome", label: "Success and failure over time", content: outcomes ? <LaunchOutcomeColumns data={outcomes} /> : <MissingData notebook="notebook 03" /> },
        ]} />
      </Scene>

      <ChapterEnd href={HREF}
        takeaway="What goes up comes down as metal smoke, and a warming planet leaves less safe room up there. The cost of connection reaches both orbit and the air." />
    </>
  )
}
