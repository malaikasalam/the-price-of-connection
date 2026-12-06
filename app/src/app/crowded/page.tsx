import { loadData } from "@/lib/data"
import { MissingData, fmt } from "@/components/blocks"
import { DebrisCloud } from "@/components/lazy"
import { ViewTabs } from "@/components/view-tabs"
import { RankedBars, ShellPanel } from "@/components/charts/bar-charts"
import { HistoryPlayer, Waffle, FlowChart, ScenarioChart, type ShellFrames } from "@/components/charts/story-charts"
import { FleetStory } from "@/components/fleet-story"
import { OrbitSankey, OrbitClusterScatter, ClusterTypeBars, ChooseK, type OrbitClusters } from "@/components/charts/cluster-charts"
import { ChapterHero, Scene, Fact, ChapterEnd } from "@/components/story"
import { OWNER_NAME } from "@/lib/owners"
import { TYPE_COLOR, SERIES } from "@/lib/colors"

type Kpis = { as_of: string; objects_in_orbit: number; debris_in_orbit: number; payloads_in_orbit: number; rocket_bodies_in_orbit: number }
type ByType = { year: number; Payload: number; "Rocket body": number; Debris: number; Unknown: number; total: number }
type Shell = { shell_low_km: number; count: number; density: number }
type Event = { launch_designator: string; debris_pieces: number; parent_name: string | null; parent_owner: string | null; debris_in_orbit: number }
type Flow = { year: number; added: number; removed: number; net: number }
type Climate = { "capacity_reduction_2100_%": { low: number; high: number } }

const HREF = "/crowded"
const EVENT_NOTE: Record<string, string> = {
  "FENGYUN 1C": "2007 Chinese anti-satellite test", "COSMOS 2251": "2009 collision with Iridium 33", "IRIDIUM 33": "2009 collision with Cosmos 2251",
  "COSMOS 1408": "2021 Russian anti-satellite test",
}

export default async function Crowded() {
  const [k, pop, shells, events, flows, frames, scen, climate] = await Promise.all([loadData<Kpis>("kpis.json"), loadData<ByType[]>("population_by_year.json"),
    loadData<Shell[]>("altitude_shells.json"), loadData<Event[]>("top_debris_events.json"), loadData<Flow[]>("flows_by_year.json"),
    loadData<ShellFrames>("shells_by_year.json"), loadData<Parameters<typeof ScenarioChart>[0]["s"]>("scenarios.json"), loadData<Climate>("climate_capacity.json")])
  const [sk, oc] = await Promise.all([loadData<{ links: { source: string; target: string; value: number }[]; note: string }>("sankey.json"), loadData<OrbitClusters>("orbit_clusters.json")])
  const lowShare = oc ? Math.round(100 * oc.profiles.filter((p) => p.median_alt_km < 2000).reduce((t, p) => t + p.share, 0)) : null
  const now = pop?.at(-1)
  const working = k ? Math.round((100 * k.payloads_in_orbit) / k.objects_in_orbit) : null
  const y2019 = pop?.find((p) => p.year === 2019)
  const grew = now && y2019 ? Math.round((100 * (now.total - y2019.total)) / y2019.total) : null
  const cross = pop?.find((p) => p.year > 2000 && p.Payload > p.Debris)
  const recent = flows?.filter((f) => f.year >= 2023 && f.year <= 2025) ?? []
  const addAvg = recent.length ? recent.reduce((s, f) => s + f.added, 0) / recent.length : null
  const remAvg = recent.length ? -recent.reduce((s, f) => s + f.removed, 0) / recent.length : null
  const peak = shells?.reduce((a, b) => (b.density > a.density ? b : a))
  const top = events?.[0]
  const ev = events?.map((e) => ({ ...e, label: e.parent_name ?? e.launch_designator,
    detail: `${EVENT_NOTE[e.parent_name ?? ""] ?? `Launch ${e.launch_designator}`} · ${OWNER_NAME[String(e.parent_owner)] ?? e.parent_owner} · ${e.debris_in_orbit.toLocaleString()} pieces still in orbit` }))
  const sc = scen?.scenarios
  const c = climate?.["capacity_reduction_2100_%"]
  return (
    <>
      <ChapterHero href={HREF}
        subQuestions={[
          "What is in orbit right now: working satellites, spent rockets or debris?",
          "How has the orbital population grown since 1957?",
          "Is orbit filling faster than it empties?",
          "Where, and how quickly, did today's fleet get built?",
          "Does orbit have natural neighbourhoods, and what lives in each?",
          "Where does the debris come from?",
          "How many objects could orbit hold by 2041 under different launch paces?",
        ]}
        answer={`Orbit holds ${k ? fmt(k.objects_in_orbit) : "—"} objects and grew ${grew ?? "—"}% since 2019. Launches now add about ${addAvg ? fmt(Math.round(addAvg / 100) * 100) : "—"} objects a year while about ${remAvg ? fmt(Math.round(remAvg / 100) * 100) : "—"} come down, so the crowd keeps growing.`} />

      <Scene n="2.1" title={`Only ${working ?? "—"}% of what is in orbit still works`}
        lead="Every tracked object in orbit today, shrunk to 100 squares."
        read="Waffle (unit chart): the number of squares encodes each type's share, so parts of a whole are read by counting rather than by comparing pie angles. Sankey: the width of each flow is the number of objects, from type to orbit zone to altitude band. Both use the fixed type colours."
        sowhat="Four in ten objects up there are dead: spent rocket stages, fragments and unknowns that nobody can steer out of the way. The Sankey shows almost all of them flow into low orbit, the same zone the working satellites use."
        source={`CelesTrak SATCAT, objects with no decay date as of ${k?.as_of ?? "—"} (notebook 01)`}
        aside={<>
          <Fact value={k ? fmt(k.objects_in_orbit) : "—"} label="objects in orbit" />
          <Fact value={k ? fmt(k.debris_in_orbit) : "—"} label="pieces of tracked debris" color={TYPE_COLOR.Debris} />
          <Fact value={k ? fmt(k.rocket_bodies_in_orbit) : "—"} label="spent rocket bodies" color={TYPE_COLOR["Rocket body"]} />
        </>}>
        <ViewTabs tabs={[
          { value: "waffle", label: "Share of each type", content: now ? <Waffle counts={now as unknown as Record<string, number>} /> : <MissingData notebook="notebook 01" /> },
          { value: "sankey", label: "Where each type sits (Sankey)", content: sk ? <OrbitSankey links={sk.links} note={sk.note} /> : <MissingData notebook="notebook 05" /> },
        ]} />
      </Scene>

      <Scene n="2.2" title="Seventy years of growth, and the last six changed everything"
        lead="Press play to watch the orbital population build up from Sputnik to today. The dashed lines mark the moments that shaped it."
        read="Stacked area over time: total height is everything in orbit, each band is one object type, payloads sit on the flat baseline so they can be read exactly. The y axis is fixed during playback, so growth shows as rising height. Switch to Share to see composition instead of size."
        sowhat={`From 1961 onward debris outnumbered working satellites. Weapons tests and one collision added thousands of fragments at once. Then mega constellations arrived, and in ${cross?.year ?? "2024"} payloads overtook debris for the first time since 1960.`}
        source="CelesTrak SATCAT, in orbit at the end of each year (notebook 01)">
        {pop ? <HistoryPlayer data={pop} /> : <MissingData notebook="notebook 01" />}
      </Scene>

      <Scene n="2.3" title="Orbit is filling faster than it empties"
        lead="Each year some objects are added (new launches, and new debris once it is catalogued) and some re-enter the atmosphere. The difference is what stays."
        read="Diverging columns on one shared axis: up is added, down is removed, the black line is the net change. Direction is shown by position and lightness, not by a second axis or extra hues."
        sowhat={`From 2023 to 2025 about ${addAvg ? fmt(Math.round(addAvg)) : "—"} objects were added each year and about ${remAvg ? fmt(Math.round(remAvg)) : "—"} came down. Re-entries are rising too, which is the start of Chapter 3.`}
        source="Derived from SATCAT stock and decay dates (notebook 04); 2026 is the year to date"
        aside={<><Fact value={addAvg ? fmt(Math.round(addAvg)) : "—"} label="added per year, 2023 to 2025" color="#334155" /><Fact value={remAvg ? fmt(Math.round(remAvg)) : "—"} label="re-entered per year, 2023 to 2025" color="#94a3b8" /></>}>
        {flows ? <FlowChart data={flows} /> : <MissingData notebook="notebook 04" />}
      </Scene>

      <Scene n="2.4" title="Today's fleet was built in a handful of years, at a handful of altitudes"
        lead="The same year drives both views. Watch the globe fill in, and watch single shells in the histogram shoot up as each constellation is deployed."
        read="Left: 3D points on their real orbital planes, because altitude and inclination are physical space. Right: histogram of 25 km shells, bar height is the number of working satellites. Both use the same colour per constellation and the same year, so a burst on the globe is the same burst in the bars."
        sowhat={peak ? `The busiest 50 km shell (${peak.shell_low_km} to ${peak.shell_low_km + 50} km) holds ${fmt(peak.count)} objects today. Crowding is not spread over the sky. It is stacked into a few thin layers, which is exactly where collisions become likely.` : undefined}
        source="CelesTrak GP elements: launch year from the international designator, altitude from mean motion with Kepler's third law (notebook 04)">
        {frames ? <FleetStory shells={frames} /> : <MissingData notebook="notebook 04" />}
      </Scene>

      <Scene n="2.5" title={oc ? `K-means finds ${oc.k} orbital neighbourhoods, and ${lowShare}% of objects live in the two lowest` : "Orbit has neighbourhoods"}
        lead="We let K-means group every sampled object by its log altitude, inclination and eccentricity, and chose the number of groups with the elbow and silhouette scores."
        read="Scatter: x is altitude on a log scale, y is the orbit's tilt; each dot is one object, coloured by its cluster on a brown ramp from the lowest to the highest neighbourhood. Bars: what each neighbourhood is made of, in the fixed type colours. Hover a cluster button to isolate it."
        sowhat={oc ? `The two low orbit neighbourhoods hold most of the crowd, and they mix working satellites with debris. The sun synchronous band around ${oc.profiles.find((p) => p.median_incl > 90)?.median_alt_km.toLocaleString() ?? "800"} km is where old fragments from 2.6 still circle. Crowding is a problem of a few neighbourhoods, not of space as a whole.` : undefined}
        source="K-means on the stratified in-orbit sample (notebook 05)">
        {oc ? <ViewTabs tabs={[
          { value: "map", label: "The neighbourhoods", content: <OrbitClusterScatter d={oc} /> },
          { value: "types", label: "What lives in each", content: <ClusterTypeBars d={oc} /> },
          { value: "k", label: "Choosing k", insight: `k = 2 or 3 score highest but only split low orbit from high orbit; ${oc.k} is the best score that still separates the families we care about.`,
            content: <ChooseK ks={oc.ks} inertia={oc.inertia} silhouette={oc.silhouette} k={oc.k} what="orbits" /> },
        ]} /> : <MissingData notebook="notebook 05" />}
      </Scene>

      <Scene n="2.6" title="Two weapons tests and one crash made the biggest debris clouds"
        lead="Debris pieces are traced back to the launch they came from. The largest clouds come from deliberate anti-satellite tests and an accidental collision, not from normal operations."
        read="Debris cloud: a stratified sample of 10,000 in-orbit objects on their real orbits, colour by type. Bars: debris pieces per parent event, sorted largest first. Shells: objects per 50 km altitude band, stacked by type."
        sowhat={top ? `${top.parent_name} alone produced ${fmt(top.debris_pieces)} catalogued pieces, and ${fmt(top.debris_in_orbit)} of them are still up there almost twenty years later. Debris high up does not clean itself away.` : undefined}
        source="CelesTrak SATCAT debris grouped by launch of origin (notebook 01)">
        <ViewTabs tabs={[
          { value: "events", label: "Top debris events", content: ev ? <RankedBars data={ev} label="label" value="debris_pieces" valueLabel="Debris pieces" color={SERIES[2]} detail="detail" height={320} /> : <MissingData notebook="notebook 01" /> },
          { value: "cloud", label: "The debris cloud (3D)", content: <DebrisCloud /> },
          { value: "shells", label: "All objects by altitude", content: shells ? <ShellPanel data={shells as never} /> : <MissingData notebook="notebook 01" /> },
        ]} />
      </Scene>

      <Scene n="2.7" title={sc ? `By 2041 orbit could hold anywhere from ${fmt(Math.round(sc[0].mid.at(-1)! / 1000) * 1000)} to ${fmt(Math.round(sc[2].mid.at(-1)! / 1000) * 1000)} objects` : "Three possible futures"}
        lead="Nobody can predict launches fifteen years ahead, so we ask what happens under three launch paces, keeping re-entries proportional to what is up there."
        read="Fan chart: the solid line is recorded history, dashed lines are scenarios, shaded bands show how much the answer moves with the re-entry rate. The grey area marks the future so it is never mistaken for data."
        sowhat={c ? `At today's pace the population still grows from ${fmt(scen?.assumptions.start_stock ?? 0)} to about ${sc ? fmt(Math.round(sc[1].mid.at(-1)! / 1000) * 1000) : "—"}. Researchers at MIT estimate that climate change could cut the number of satellites orbit can safely hold by ${c.low} to ${c.high}% by 2100. More objects, less safe room: Chapter 3 explains why.` : undefined}
        source="Stock and flow scenarios from SATCAT history (notebook 04); Parker and Linares (2025), MIT">
        {scen ? <ScenarioChart s={scen} /> : <MissingData notebook="notebook 04" />}
      </Scene>

      <ChapterEnd href={HREF}
        takeaway="Orbit is not running out of space evenly. A few thin shells are filling fast, the old debris is not leaving, and the launch pace decides how bad it gets." />
    </>
  )
}
