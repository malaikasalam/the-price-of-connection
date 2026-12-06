// Fixed colour per entity (never by rank). Light-mode steps of the validated categorical palette.
export const SERIES = ["#257de0", "#f47230", "#00b894", "#f2a600", "#ee7fac", "#008a17", "#6a4ce2", "#ec4647"]
export const GRAY = "#a3a9b2"
export const TYPE_COLOR: Record<string, string> = {
  Payload: SERIES[0],
  "Rocket body": SERIES[1],
  Debris: SERIES[2],
  Unknown: GRAY,
}
export const TYPE_ORDER = ["Payload", "Rocket body", "Debris", "Unknown"] as const

// Pakistan has one colour on every page, and no other series uses it (similarity principle).
export const PK = SERIES[6]

// Constellation groups (Chapter 1 and 2). Starlink keeps the payload blue because every Starlink is a payload.
export const GROUP_COLOR: Record<string, string> = {
  Starlink: SERIES[0],
  OneWeb: SERIES[4],
  Kuiper: SERIES[3],
  "China megaconstellations": SERIES[7],
  Other: GRAY,
}

// Ordered categories (income groups) use luminance, light to dark, never hue.
export const INCOME_ORDER = ["Low income", "Lower middle income", "Upper middle income", "High income"] as const
export const INCOME_COLOR: Record<string, string> = {
  "Low income": "#9dc8f7",
  "Lower middle income": "#519ced",
  "Upper middle income": "#2370cd",
  "High income": "#0e3d7e",
}

// Groups found by clustering are ordered (orbits low to high, countries least to most connected),
// so each gets a luminance ramp of a hue no other series uses: brown for orbit clusters, green for country clusters.
export const ORBIT_CLUSTER = ["#dcc0a6", "#b07d55", "#7c4a2a", "#3f2414", "#2a170c", "#1a0e07"]
export const COUNTRY_CLUSTER = ["#bbf7d0", "#4ade80", "#15803d", "#14532d", "#052e16", "#022c22"]

// Direction without hue: dark = added to orbit, light = removed by re-entry.
export const FLOW_IN = "#334155"
export const FLOW_OUT = "#94a3b8"

// Sequential blue ramp: light = low, dark = high.
export const SEQ_BLUE = ["#cce3fd", "#b6d5f8", "#9dc8f7", "#84b9f3", "#6aabf1", "#519ced", "#338ced", "#257de0", "#2370cd", "#1b64be", "#1757ac", "#0f4a96", "#0e3d7e"]
export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
// 3D scenes
export const SCENE_BG = "#eef1f5"
export const EARTH_FILL = "#dfe9f5"
export const EARTH_LINES = "#7d8fa6"
