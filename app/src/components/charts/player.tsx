"use client"
import { useEffect, useRef, useState } from "react"
import { Pause, Play, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Slider } from "@/components/ui/slider"

/**
 * Steps through a list of frames (years) on a timer.
 * Readers who ask for reduced motion start on the last frame and nothing plays until they press Play.
 */
export function usePlayer(n: number, { interval = 450, autoplay = true, loop = false } = {}) {
  const [i, setI] = useState(autoplay ? 0 : n - 1)
  const [playing, setPlaying] = useState(autoplay)
  const checked = useRef(false)
  useEffect(() => {
    if (!playing) return
    // Respect reduced motion: on the first autoplay, jump straight to the last frame instead of animating.
    if (!checked.current) {
      checked.current = true
      if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
        const t = setTimeout(() => { setI(n - 1); setPlaying(false) }, 0)
        return () => clearTimeout(t)
      }
    }
    const t = setInterval(() => setI((k) => {
      if (k >= n - 1) { if (loop) return 0; setPlaying(false); return k }
      return k + 1
    }), interval)
    return () => clearInterval(t)
  }, [playing, n, interval, loop])
  const toggle = () => { checked.current = true; if (!playing && i >= n - 1) setI(0); setPlaying(!playing) }
  return { i: Math.min(i, n - 1), setI: (k: number) => { setPlaying(false); setI(k) }, playing,
    toggle, restart: () => { checked.current = true; setI(0); setPlaying(true) } }
}

/** Play, restart and a year slider. The big year label is the anchor the eye returns to while the chart moves. */
export function PlayerBar({ label, i, n, playing, toggle, restart, setI, children }: {
  label: string; i: number; n: number; playing: boolean; toggle: () => void; restart: () => void; setI: (k: number) => void; children?: React.ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button size="icon" variant="outline" className="size-8" onClick={toggle} aria-label={playing ? "Pause" : "Play"}>
        {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
      </Button>
      <Button size="icon" variant="ghost" className="size-8" onClick={restart} aria-label="Play from the start"><RotateCcw className="size-4" /></Button>
      <Slider className="w-40 sm:w-56" min={0} max={n - 1} step={1} value={[i]} onValueChange={(v) => setI(v[0])} aria-label="Year" />
      <span className="text-2xl font-semibold tabular-nums tracking-tight">{label}</span>
      {children && <div className="ml-auto">{children}</div>}
    </div>
  )
}
