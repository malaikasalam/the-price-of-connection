import { loadData } from "@/lib/data"
import { MissingData } from "@/components/blocks"
import { ViewTabs } from "@/components/view-tabs"
import { CorrelationHeatmap } from "@/components/charts/analysis-charts"
import { ChiTable } from "@/components/charts/chi-table"
import { ChapterHero, Scene, ChapterEnd } from "@/components/story"
import { OutlierBoxes, PcaBiplot, type Outliers, type Pca, type OrbitClusters } from "@/components/charts/cluster-charts"

type Corr = { features: string[]; r: number[][] }
type Chi = { test: string; chi2: number; dof: number; p_value: number; cramers_v: number; n: number; reject_h0: boolean }

const HREF = "/methods"

const PIPELINE = [
  ["Clean", "De-duplication of NORAD numbers and launches; error checks (decay before launch, perigee above apogee, IQR and z score); one date format; ISO-3 country codes; a stated rule for every missing column; enrichment with orbit zone, altitude, era and constellation."],
  ["Transform and integrate", "TLE and OMM parsed into orbital fields; World Bank reshaped from wide to long; cables flattened from GeoJSON; sources joined on country (ISO-3) and NORAD number."],
  ["Reduce", "Record, attribute and temporal redundancy removed (period dropped after the Kepler check; latest element set only); correlation and chi-square; aggregation; 50 km and 25 km shell histograms; stratified sampling; K-means and hierarchical clustering; PCA."],
  ["Derive the story layer", "Notebook 04 rebuilds stock and flow, scenarios, the fleet by launch year, the income group test and landing groups, and catches stale values. Notebook 05 runs outlier checks, K-means, PCA, Ward clustering and the Sankey flows."],
  ["Publish", "Small JSON files per chart; the browser only draws. Every notebook logs rows in, rows out and why."],
]

const CHARTS: [string, string, string, string][] = [
  ["Fleet assembly (prologue, 2.4)", "Points in 3D", "Position = real orbit; hue = constellation", "3D only where the data is physical space; draw range grows by launch year so dots never jump"],
  ["Satellites over Pakistan (1.1)", "Stacked area", "x = hour; height = count; hue = operator", "Part to whole over a continuous 24 h cycle"],
  ["Constellations (1.2), debris events (2.5)", "Ranked horizontal bars", "Length; one hue", "Length is the most accurate channel after position; sorted so rank reads instantly"],
  ["Internet and cables (1.3)", "Choropleth + lines + points", "Lightness = % online; line = cable", "Choropleth only for a rate, never for counts, since big countries would dominate"],
  ["Every country by landings (1.3)", "Strip plot with box", "Position on one 0 to 100% scale", "Shows every country, so no average hides the spread"],
  ["Wealth check (1.4)", "Scatter, then small multiples", "x log satellites, y % online; lightness = income", "Ordered categories get lightness, not hue; identical axes across panels"],
  ["What is up there (2.1)", "Waffle (unit chart)", "Count of squares; type hue", "Part to whole without pie angles"],
  ["Seventy years (2.2)", "Animated stacked area", "Height on a fixed axis; type hue; event lines", "Time series played forward; payload on the baseline for exact reading"],
  ["Stock and flow (2.3)", "Diverging columns + line", "Position above or below zero; lightness for direction", "One shared axis instead of a dual axis chart"],
  ["Altitude shells (2.4)", "Animated histogram", "Bar height; constellation hue", "Fixed y axis during playback; linked to the globe by one shared year"],
  ["Scenarios (2.6)", "Fan chart", "Line position; band for uncertainty; dashed future", "The future is shaded so it is never read as data"],
  ["Aluminium oxide (3.2)", "Line with band", "Position; band area", "Continuous uncertainty reads better as a band than as whiskers"],
  ["Climate capacity (3.3)", "Bullet bar", "Length with a striped uncertain range", "A single cited range needs one simple mark, not a chart"],
  ["Launch sites (3.4)", "Proportional symbol map", "Bubble area scaled by square root", "Area, not radius, is proportional, so sizes are not exaggerated"],
  ["Which satellites crossed Pakistan (1.1)", "Ranked horizontal bars", "Length; one hue", "Answers \"which\" at the level of operators; names on hover in the globe"],
  ["Pakistan's satellites (1.2)", "Dot timeline in two lanes", "x = launch year; lane = orbit type; Pakistan purple", "Six objects need labels, not an axis of numbers"],
  ["Country clusters (1.6)", "Dendrogram, cards, scatter, crosstab", "Join height = dissimilarity; green lightness = ordered group", "The tree shows how groups form; the crosstab tests them against income"],
  ["Where each type sits (2.1)", "Sankey", "Flow width = number of objects", "Shows a two step part to whole (type → zone → altitude) in one view"],
  ["Orbit neighbourhoods (2.5)", "Scatter + stacked bars", "Log altitude × inclination; brown lightness = cluster", "Clusters are shown in real orbital terms, not abstract component axes"],
  ["Choosing k (1.6, 2.5)", "Two line charts", "Position; chosen k marked", "Elbow and silhouette side by side instead of a dual axis"],
  ["Outliers (M.2)", "Box plots on a log axis", "Box = middle half; whiskers = 1.5 IQR; rings = flagged points", "Shows why flagged altitudes are real orbits, not errors"],
  ["PCA (M.2)", "Biplot", "Position in PC space; arrows = loadings; brown = cluster", "2D instead of 3D, so position is never distorted by perspective"],
]

const GESTALT: [string, string][] = [
  ["Similarity", "One fixed colour per object type, per constellation and for Pakistan, the same on every page."],
  ["Proximity", "Each scene keeps its chart, its key numbers and its notes together; small multiples sit side by side."],
  ["Enclosure", "Every scene lives in one card; the benefit and cost columns of the verdict are separate boxes."],
  ["Connection", "Cable lines join landing points; the shared year links the globe and the histogram."],
  ["Continuity", "Orbits on the globe, aligned time axes, and event lines that run through the stacked area."],
  ["Common fate", "Satellites of one constellation appear together in the same shell; objects of one K-means cluster light up together when its button is hovered."],
  ["Figure and ground", "Pakistan in purple against muted countries; the future shaded grey behind the scenarios."],
]

const STORY: [string, string][] = [
  ["Structure", "Prologue (hook), three chapters (benefit, cost in orbit, cost in the air), verdict, methods. Each chapter opens with its question and short answer and closes with a takeaway and a bridge to the next."],
  ["Action titles", "Every scene title states the finding (\"Only 58% of what is in orbit still works\"), not the topic (\"Object types\")."],
  ["Reading support", "Each scene has a \"How to read it\" note that names the marks and channels, and a \"So what\" note that ties it back to the chapter question."],
  ["Animation", "Used only when time is the variable: history, fleet assembly, shells. Fixed axes during playback, play and pause on every animation, and readers who ask for reduced motion see the final frame."],
  ["Honesty", "Scenarios are labelled as scenarios, published figures are labelled as context, and the verdict grades every answer by how strong its evidence is."],
]

function Table({ head, rows }: { head: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground"><tr>{head.map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}</tr></thead>
        <tbody>{rows.map((r) => <tr key={r[0]} className="border-t align-top">{r.map((c, i) => <td key={i} className={i === 0 ? "px-3 py-2 font-medium" : "px-3 py-2 text-muted-foreground"}>{c}</td>)}</tr>)}</tbody>
      </table>
    </div>
  )
}

export default async function Methods() {
  const [corr, chi1, chi3, outl, pca, oc, issues] = await Promise.all([loadData<Corr>("correlation_matrix.json"), loadData<Chi[]>("chi_square.json"), loadData<Chi[]>("chi_square_launch.json"),
    loadData<Outliers>("outliers.json"), loadData<Pca>("pca_2d.json"), loadData<OrbitClusters>("orbit_clusters.json"),
    loadData<{ country: string; value: number; year: number; rule: string; action: string }[]>("data_issues.json")])
  return (
    <>
      <ChapterHero href={HREF} />

      <Scene n="M.1" title="Five steps from raw catalogues to small chart files" lead="Five notebooks follow the course pipeline. Notebooks 01 to 03 clean and reduce the sources; notebooks 04 and 05 build the story layer, the clustering and the quality checks from their exports.">
        <ol className="grid gap-3 md:grid-cols-5">
          {PIPELINE.map(([t, d], i) => (
            <li key={t} className="rounded-lg border p-3">
              <span className="grid size-7 place-items-center rounded-full bg-accent text-xs font-semibold text-primary">{i + 1}</span>
              <div className="mt-2 text-sm font-medium">{t}</div>
              <div className="mt-1 text-xs text-muted-foreground">{d}</div>
            </li>))}
        </ol>
      </Scene>

      <Scene n="M.2" title="Data reduction: outliers, redundant features, related variables, fewer dimensions"
        read="Box plots: the box is the middle half, whiskers reach 1.5 IQR, rings are flagged points. Heatmap: diverging palette centred on zero. Chi-square: p value for whether two categories are related, Cramér's V (0 to 1) for how strongly, because with tens of thousands of rows almost every test is significant. Biplot: dots in principal component space, arrows show how each original feature loads on the two components."
        source="Notebooks 01, 03 and 05">
        <ViewTabs tabs={[
          { value: "out", label: "Outliers (IQR and z score)", insight: "Altitude is checked per object type. Most flagged values are real geostationary or elliptical orbits, so they are kept rather than deleted.",
            content: outl ? <OutlierBoxes o={outl} /> : <MissingData notebook="notebook 05" /> },
          { value: "corr", label: "Correlation", insight: "Apogee, period and mean altitude move together (r 0.87 to 0.95). Period follows from altitude by Kepler's third law, so it was used as a check and then dropped.",
            content: corr ? <CorrelationHeatmap features={corr.features} r={corr.r} /> : <MissingData notebook="notebook 01" /> },
          { value: "chi", label: "Chi-square tests", insight: "All four tests are significant, but the effect sizes are small to moderate (V 0.10 to 0.31).",
            content: chi1 || chi3 ? <ChiTable rows={[...(chi1 ?? []), ...(chi3 ?? [])]} /> : <MissingData notebook="notebooks 01 and 03" /> },
          { value: "pca", label: "PCA", insight: "Five orbital features (log apogee, log perigee, log mean altitude, inclination, eccentricity) reduced to principal components. Log apogee and log mean altitude point almost the same way, confirming the redundancy found in the correlation matrix; perigee and eccentricity pull the second component apart, separating elliptical transfer orbits (top) from circular high orbits (bottom).",
            content: pca && oc ? <PcaBiplot p={pca} names={oc.profiles.map((x) => x.name)} /> : <MissingData notebook="notebook 05" /> },
        ]} />
      </Scene>

      <Scene n="M.3" title="Data errors we caught, and what we did about them"
        lead="Error detection is part of cleaning. While building the story we found values that looked like data but were not current measurements."
        source="Notebook 04 (data_issues.json)">
        {issues && issues.length ? (
          <Table head={["Country", "Value", "Year of value", "Rule", "Action"]} rows={issues.map((r) => [r.country, `${r.value}%`, `${r.year}`, r.rule, r.action])} />
        ) : <p className="text-sm text-muted-foreground">No issues found.</p>}
        <p className="mt-3 text-xs text-muted-foreground">Effect: without this fix, four places (three territories and North Korea) showed 0% of people online on the map, and the low income group correlation in 1.5 moved from about zero to −0.15. Notebook 02 should apply the same rule so the fix lives at the source.</p>
      </Scene>

      <Scene n="M.4" title="Every chart, its marks and channels, and why we chose it">
        <Table head={["View", "Chart", "Marks and channels", "Why this form"]} rows={CHARTS} />
      </Scene>

      <Scene n="M.5" title="Gestalt principles we designed with">
        <Table head={["Principle", "Where it shows"]} rows={GESTALT} />
      </Scene>

      <Scene n="M.6" title="How the story is told">
        <Table head={["Choice", "What we did"]} rows={STORY} />
      </Scene>

      <ChapterEnd href={HREF} />
    </>
  )
}
