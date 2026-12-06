"use client"
import dynamic from "next/dynamic"

const Loading = () => <div className="flex h-96 items-center justify-center text-sm text-muted-foreground">Loading…</div>
export const SatelliteGlobe = dynamic(() => import("@/components/three/satellite-globe"), { ssr: false, loading: Loading })
export const DebrisCloud = dynamic(() => import("@/components/three/debris-cloud"), { ssr: false, loading: Loading })
export const ConnectivityMap = dynamic(() => import("@/components/maps/connectivity-map"), { ssr: false, loading: Loading })
export const LaunchSitesMap = dynamic(() => import("@/components/maps/launch-sites-map"), { ssr: false, loading: Loading })
