"use client"
import { useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { Menu, X } from "lucide-react"
import { cn } from "@/lib/utils"
import { CHAPTERS } from "@/lib/story"

/** Story navigation: chapters in reading order, with a progress line under the header. */
export function SiteNav() {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  const idx = Math.max(0, CHAPTERS.findIndex((c) => c.href === path))
  const item = (href: string) => cn("rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground hover:bg-accent whitespace-nowrap",
    path === href && "bg-accent text-primary font-medium")
  return (
    <>
      <nav className="ml-auto hidden lg:flex gap-1 text-sm" aria-label="Story chapters">
        {CHAPTERS.map((c) => <Link key={c.href} href={c.href} className={item(c.href)}>{c.short}</Link>)}
      </nav>
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-nav"
        aria-label={open ? "Close menu" : "Open menu"}
        className="ml-auto grid size-9 place-items-center rounded-md border bg-white text-foreground lg:hidden">
        {open ? <X className="size-4" /> : <Menu className="size-4" />}
      </button>
      {open && (
        <nav id="mobile-nav" className="absolute inset-x-0 top-full border-b bg-white shadow-sm lg:hidden">
          <div className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-3 text-sm">
            {CHAPTERS.map((c) => <Link key={c.href} href={c.href} onClick={() => setOpen(false)} className={cn(item(c.href), "py-2.5")}>
              {c.kicker}: {c.title}</Link>)}
          </div>
        </nav>
      )}
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-transparent" aria-hidden>
        <div className="h-full bg-primary transition-all duration-500" style={{ width: `${((idx + 1) / CHAPTERS.length) * 100}%` }} />
      </div>
    </>
  )
}
