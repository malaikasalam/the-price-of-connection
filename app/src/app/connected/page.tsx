import { loadData } from "@/lib/data"
import { MissingData, fmt } from "@/components/blocks"
import { SatelliteGlobe, ConnectivityMap } from "@/components/lazy"
import { ViewTabs } from "@/components/view-tabs"
import { RankedBars } from "@/components/charts/bar-charts"
import { OverheadArea } from "@/components/charts/time-charts"
import { WealthCheck, LandingStrip } from "@/components/charts/story-charts"
import { PakistanTimeline, CountryDendrogram, CountryClusterCards, CountryClusterScatter, ClusterIncomeCrosstab, ChooseK, type PkSats, type CountryClusters } from "@/components/charts/cluster-charts"
import { ChapterHero, Scene, Fact, ChapterEnd } from "@/components/story"
import { SERIES, PK } from "@/lib/colors"

type Country = { iso3: string; country: string; region: string; income?: string; internet_pct: number | null; year: number | null; payloads_ever: number; payloads_in_orbit: number; landing_points: number }
type Const = { constellation: string; operator: string; purpose: string; satellites: number; median_alt_km: number }
type Hourly = { hour_pkt: string; overhead: number; Starlink: number; OneWeb: number; Other: number }
type Wealth = { overall: { spearman: number; n: number }; groups: { income: string; spearman: number; n: number; median_internet: number }[];
  pakistan?: { income: string; internet_pct: number; payloads_ever: number; peer_median_internet: number } }
type LG = { group: string; n: number; q1: number; median: number; q3: number; points: { iso3: string; country: string; v: number; income?: string }[] }

const HREF = "/connected"

export default async function Connected() {
  const [countries, consts, pk, wealth, landing, pks, cc] = await Promise.all([loadData<Country[]>("countries_story.json"),
    loadData<Const[]>("constellations.json"), loadData<Hourly[]>("pakistan_overhead_hourly.json"),
    loadData<Wealth>("wealth_check.json"), loadData<LG[]>("landing_groups.json"), loadData<PkSats>("pakistan_satellites.json"),
    loadData<CountryClusters>("country_clusters.json")])
  const crossing = pks?.crossing_24h.by_constellation.map((r) => ({ ...r, detail: `crossed Pakistan at least once in 24 hours` }))
  const pakCluster = cc && cc.pakistan_cluster != null ? cc.profiles[cc.pakistan_cluster] : null
  const pakPoint = cc?.points.find((p) => p.iso3 === "PAK")
  const clusterMates = cc && pakCluster ? cc.points.filter((p) => p.c === pakCluster.cluster && p.iso3 !== "PAK") : []
  const moreSats = clusterMates.filter((p) => p.sats > (pakPoint?.sats ?? 0)).map((p) => p.country)
  const rankOnline = pakPoint ? clusterMates.filter((p) => p.online > pakPoint.online).length + 1 : null
  const total = consts?.reduce((s, c) => s + c.satellites, 0) ?? 0
  const starlink = consts?.find((c) => c.constellation === "Starlink")?.satellites ?? 0
  const share = total ? Math.round((100 * starlink) / total) : null
  const avg = pk ? pk.reduce((s, r) => s + r.overhead, 0) / pk.length : null
  const lo = pk ? pk.reduce((a, b) => (b.overhead < a.overhead ? b : a)) : null
  const hi = pk ? pk.reduce((a, b) => (b.overhead > a.overhead ? b : a)) : null
  const starShare = pk ? Math.round((100 * pk.reduce((s, r) => s + r.Starlink, 0)) / pk.reduce((s, r) => s + r.overhead, 0)) : null
  const bars = consts?.filter((c) => c.constellation !== "Other").slice(0, 8)
    .map((r) => ({ ...r, detail: `${r.operator} · ${r.purpose} · about ${Number(r.median_alt_km).toLocaleString()} km up` }))
  const pak = wealth?.pakistan
  const groupsRange = wealth ? `${Math.min(...wealth.groups.map((g) => g.spearman)).toFixed(2)} to ${Math.max(...wealth.groups.map((g) => g.spearman)).toFixed(2)}` : ""
  const none = landing?.find((g) => g.group.startsWith("None")), most = landing?.at(-1)
  return (
    <>
      <ChapterHero href={HREF}
        subQuestions={[
          "How many satellites are above Pakistan right now, and which ones are they?",
          "Which satellites has Pakistan launched itself?",
          "Who runs the satellites that connect us?",
          "If satellites are so important, why does the internet still travel under the sea?",
          "Do countries that own satellites have more people online, once wealth is taken into account?",
          "If we let the data group countries by itself, where does Pakistan land?",
        ]}
        answer={`About ${avg?.toFixed(0) ?? "—"} satellites are over Pakistan at any moment, most of them Starlink. But cables still carry the internet, and a country's wealth, not its satellites, best predicts how many people are online.`} />

      <Scene n="1.1" title={`At any moment, about ${avg?.toFixed(0) ?? "—"} satellites are over Pakistan`}
        lead="We propagated every active satellite with SGP4 for 24 hours and counted how many had their ground point inside Pakistan each hour. Press play on the globe, then switch to the hourly view."
        read="Globe: each dot is one satellite at its computed position, coloured by operator. 3D is used here because orbits really are 3D. Hourly view: stacked areas, height is the number overhead, colour is the operator."
        sowhat={`Pakistan is never without coverage, and ${starShare ?? "most"}% of what passes over belongs to one company. Whoever controls the constellation controls the service.`}
        source="CelesTrak GP elements propagated with SGP4 (notebook 02)"
        aside={<>
          <Fact value={avg ? avg.toFixed(0) : "—"} label="satellites over Pakistan on average" color={PK} />
          <Fact value={lo && hi ? `${lo.overhead.toFixed(0)} to ${hi.overhead.toFixed(0)}` : "—"} label={`lowest at ${lo?.hour_pkt ?? ""}, highest at ${hi?.hour_pkt ?? ""} Pakistan time`} />
          <Fact value={starShare != null ? `${starShare}%` : "—"} label="of them are Starlink" color={SERIES[0]} />
        </>}>
        <ViewTabs tabs={[
          { value: "globe", label: "Live globe (3D)", content: <SatelliteGlobe /> },
          { value: "pk", label: "Over Pakistan, hour by hour", content: pk ? <OverheadArea data={pk} /> : <MissingData notebook="notebook 02" /> },
          { value: "which", label: "Which satellites crossed Pakistan", insight: pks ? `${pks.crossing_24h.total.toLocaleString()} of the ${pks.crossing_24h.active_total.toLocaleString()} active satellites crossed Pakistan at least once in 24 hours. Hover the globe dots for individual names.` : undefined,
            content: crossing ? <RankedBars data={crossing} label="constellation" value="satellites" valueLabel="Satellites" detail="detail" height={360} /> : <MissingData notebook="notebook 05" /> },
        ]} />
      </Scene>

      <Scene n="1.2" title={pks ? `Pakistan has launched ${pks.payloads_ever} satellites; ${pks.satellites.length} of them appear in today's active list` : "Pakistan's own satellites"}
        lead="Of all the satellites over Pakistan, only a handful are Pakistan's own. Most of them went up in the last two years."
        read="Timeline: x is launch year, the two lanes separate geostationary from low orbit, and each purple dot is one satellite. Purple is Pakistan's colour on every page. The table gives the orbit details from the latest element sets."
        sowhat={pks ? `Pakistan has ${pks.payloads_in_orbit} payloads in orbit, while ${fmt(pks.crossing_24h.total)} satellites crossed the country in a single day. One active geostationary satellite and a few small low orbit ones cannot match thousands of foreign satellites for coverage, so Pakistan's connectivity from space is mostly rented.` : undefined}
        source="CelesTrak GP elements (names matched by prefix: PRSS, PRSC, PAKSAT, PAKTES); SATCAT owner code PAKI for totals (notebooks 01 and 05)"
        aside={<>
          <Fact value={pks ? `${pks.payloads_ever}` : "—"} label="satellites Pakistan has ever launched (SATCAT)" color={PK} />
          <Fact value={pks ? `${pks.payloads_in_orbit}` : "—"} label="still in orbit" color={PK} />
        </>}>
        {pks ? <PakistanTimeline p={pks} /> : <MissingData notebook="notebook 05" />}
      </Scene>

      <Scene n="1.3" title={`One company runs ${share ?? "—"}% of all active satellites`}
        lead="Group the active satellites by constellation name and one bar dwarfs the rest."
        read="Horizontal bars sorted largest first: length encodes the number of satellites, the most accurate channel after position. One hue, because the bars are already labelled."
        sowhat="Satellite connectivity is concentrated in very few hands, and almost none of them are in the countries being connected."
        source="CelesTrak GP elements, grouped by constellation name (notebook 02)"
        aside={<><Fact value={fmt(starlink)} label="Starlink satellites active" color={SERIES[0]} /><Fact value={fmt(total)} label="active satellites in total" /></>}>
        {bars ? <RankedBars data={bars} label="constellation" value="satellites" valueLabel="Satellites" detail="detail" height={330} /> : <MissingData notebook="notebook 02" />}
      </Scene>

      <Scene n="1.4" title="Yet the internet itself travels under the sea"
        lead="About 99% of international internet traffic moves through submarine fibre cables (UN, 2026). Satellites fill gaps; cables carry the load. Our data has no traffic split, so we test the next best thing: do countries with more cable landings have more people online?"
        read="Map: colour lightness encodes the share of people online (a rate, so a choropleth is fair); lines are cables, dots are landing points. Strip plot: every country is a dot on one shared 0 to 100% scale, the box is the middle half, the dark line is the median."
        sowhat={`More landings go with more people online (median ${most?.median ?? "—"}% for countries with over 20 landings). But look at the countries with no landing at all: they run from under 15% online (Central African Republic) to over 90% (Austria), with a median of ${none?.median ?? "—"}%. Inside that one row the dots sort from light to dark, poor to rich. Landlocked countries reach the cables through their neighbours if they can pay. Geography matters, money matters more.`}
        source="World Bank IT.NET.USER.ZS; TeleGeography submarine cable map; UN News (2026)">
        <ViewTabs tabs={[
          { value: "map", label: "Map: internet use and cables", content: countries ? <ConnectivityMap countries={countries} /> : <MissingData notebook="notebook 02" /> },
          { value: "strip", label: "Every country by cable landings", content: landing ? <LandingStrip groups={landing} /> : <MissingData notebook="notebook 04" /> },
        ]} />
      </Scene>

      <Scene n="1.5" title="Owning satellites does not make a country connected. Wealth does."
        lead={`Across all countries, more satellites goes with more people online (Spearman ρ = ${wealth?.overall.spearman.toFixed(2) ?? "—"}). But rich countries both launch satellites and build networks. Split the countries by World Bank income group and see what is left of the link.`}
        read="Scatter: x is satellites ever launched (log scale, so 0, 10 and 10,000 all fit), y is the share online. Colour lightness shows income group because income is ordered. Small multiples keep the axes identical so panels compare by position."
        sowhat={pak ? `Inside each income group the link weakens to ρ ${groupsRange}. Pakistan has launched ${pak.payloads_ever} satellites and has ${pak.internet_pct}% of people online, right next to the ${pak.peer_median_internet}% median of its lower middle income peers. Satellites did not move it ahead of them.` : undefined}
        source="World Bank internet users and income groups; SATCAT owners mapped to countries; Spearman correlation in notebook 04">
        {countries && wealth ? <WealthCheck data={countries} w={wealth} /> : <MissingData notebook="notebook 04" />}
      </Scene>

      <Scene n="1.6" title={pakCluster ? `Left to group countries on its own, the data puts Pakistan with the "${pakCluster.name.toLowerCase()}"` : "Countries grouped by the data"}
        lead="Instead of using World Bank labels, we let hierarchical clustering group countries on four standardised features: share online, income group, cable landings and satellites launched."
        read="Dendrogram: countries merge from the bottom up, and the height of each join is how different the two groups are. The dashed line cuts the tree where the silhouette score is best. Cards and scatter use the same green ramp, light for the least connected group, dark for the most."
        sowhat={pakCluster && pakPoint ? `Pakistan sits in a group whose median is ${pakCluster.median_online}% online. Within that group it ranks ${rankOnline === 1 ? "first" : `number ${rankOnline}`} of ${clusterMates.length + 1} for internet use, and ${moreSats.length === 0 ? "no member" : moreSats.length === 1 ? `only ${moreSats[0]}` : `only ${moreSats.length} members`} launched more satellites. It is at the top of its group but still in it: satellites have not lifted it into the connected majority.` : undefined}
        source="Ward linkage on standardised features; k chosen by silhouette score; adjusted Rand index against income groups (notebook 05)">
        {cc ? <ViewTabs tabs={[
          { value: "tree", label: "Dendrogram", content: <CountryDendrogram d={cc} /> },
          { value: "groups", label: "The groups", content: <div className="grid gap-4"><CountryClusterCards d={cc} /><CountryClusterScatter d={cc} /></div> },
          { value: "income", label: "Clusters vs income groups", content: <ClusterIncomeCrosstab d={cc} /> },
          { value: "k", label: "Choosing the number of groups", insight: `Silhouette score for each cut of the tree. ${cc.k} groups score best (two groups only separate the least connected countries from everyone else).`,
            content: <ChooseK ks={Object.keys(cc.silhouette).map(Number)} silhouette={Object.values(cc.silhouette)} k={cc.k} what="countries" /> },
        ]} /> : <MissingData notebook="notebook 05" />}
      </Scene>

      <ChapterEnd href={HREF}
        takeaway="Satellites keep Pakistan covered around the clock, but almost all of them are foreign, the internet still rides on cables, and money, not satellites, decides who gets online." />
    </>
  )
}
