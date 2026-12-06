// The story spine: one place that defines the order of the dashboard and the sentence that carries the reader to the next page.
export type Chapter = { href: string; short: string; kicker: string; title: string; question: string; bridge?: string }

export const CHAPTERS: Chapter[] = [
  { href: "/", short: "Prologue", kicker: "Prologue", title: "Look up",
    question: "What is actually orbiting above us?",
    bridge: "Start with the reason we put satellites up there at all: they connect us." },
  { href: "/connected", short: "1 · Connected", kicker: "Chapter 1 · The benefit", title: "How satellites connect us",
    question: "How are we connected through satellites, and does owning them make a country more connected?",
    bridge: "That connection needs thousands of new satellites every year. Where do they all go?" },
  { href: "/crowded", short: "2 · Crowded", kicker: "Chapter 2 · The cost in orbit", title: "Orbit is filling up",
    question: "How crowded is Earth's orbit, and where is it heading?",
    bridge: "Nothing in low orbit stays there forever. Everything that goes up eventually comes down." },
  { href: "/atmosphere", short: "3 · Atmosphere", kicker: "Chapter 3 · The cost in the air", title: "What burning satellites leave behind",
    question: "How do satellites affect Earth's atmosphere, and how does the atmosphere affect orbit?",
    bridge: "Benefit, crowding, pollution. Time to add it all up." },
  { href: "/verdict", short: "Verdict", kicker: "Epilogue", title: "The price, added up",
    question: "Is the connection worth its price, and what does it mean for Pakistan?",
    bridge: "Want to check our work? See how the data was cleaned, reduced and drawn." },
  { href: "/methods", short: "Methods", kicker: "Behind the charts", title: "How we built it",
    question: "How was the data wrangled, and why does each chart look the way it does?" },
]

export function neighbours(href: string) {
  const i = CHAPTERS.findIndex((c) => c.href === href)
  return { current: CHAPTERS[i], index: i, prev: CHAPTERS[i - 1], next: CHAPTERS[i + 1] }
}
