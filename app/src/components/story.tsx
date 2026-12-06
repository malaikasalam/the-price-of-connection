import Link from "next/link"
import { ArrowLeft, ArrowRight, Eye } from "lucide-react"
import { neighbours } from "@/lib/story"
import { cn } from "@/lib/utils"

/** Opening of every chapter: where we are in the story, the question, the sharper sub questions, and the short answer. */
export function ChapterHero({ href, subQuestions, answer, children }:
  { href: string; subQuestions?: string[]; answer?: string; children?: React.ReactNode }) {
  const { current, index } = neighbours(href)
  return (
    <section className="mb-10 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end">
      <div>
        <div className="text-xs font-medium uppercase tracking-wider text-primary">{current.kicker}</div>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{current.title}</h1>
        <p className="mt-3 max-w-2xl text-base text-muted-foreground">{current.question}</p>
        {children}
      </div>
      {(subQuestions || answer) && (
        <div className="rounded-xl border bg-card p-5 shadow-sm">
          {subQuestions && <>
            <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">In this chapter</div>
            <ol className="mt-2 grid gap-1.5 text-sm">
              {subQuestions.map((q, i) => (
                <li key={q} className="flex gap-2"><span className="tabular-nums text-muted-foreground">{index}.{i + 1}</span><span>{q}</span></li>
              ))}
            </ol>
          </>}
          {answer && <div className={cn("text-sm", subQuestions && "mt-4 border-t pt-3")}>
            <span className="font-medium">Short answer: </span><span className="text-muted-foreground">{answer}</span>
          </div>}
        </div>
      )}
    </section>
  )
}

/**
 * One step of the story. The title states the finding (an action title, not a topic),
 * the chart proves it, "How to read" names the marks and channels, and "So what" links it to the chapter question.
 */
export function Scene({ id, n, title, lead, read, sowhat, source, children, aside }: {
  id?: string; n: string; title: string; lead?: string; read?: string; sowhat?: string; source?: string
  children: React.ReactNode; aside?: React.ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-24 border-t py-10 first:border-t-0 first:pt-0">
      <div className="mb-5 grid gap-x-8 gap-y-2 lg:grid-cols-[4rem_minmax(0,1fr)]">
        <div className="text-sm font-medium tabular-nums text-primary">{n}</div>
        <div className="max-w-3xl">
          <h2 className="text-xl font-semibold tracking-tight sm:text-2xl">{title}</h2>
          {lead && <p className="mt-2 text-sm text-muted-foreground sm:text-base">{lead}</p>}
        </div>
      </div>
      <div className={cn("grid gap-6 lg:pl-24", aside && "xl:grid-cols-[minmax(0,1fr)_18rem]")}>
        <div className="min-w-0 rounded-xl border bg-card p-4 shadow-sm sm:p-5">
          {children}
          {source && <div className="mt-3 border-t pt-2 text-[11px] text-muted-foreground">Source: {source}</div>}
        </div>
        {aside && <div className="grid content-start gap-4">{aside}</div>}
      </div>
      {(read || sowhat) && (
        <div className="mt-4 grid gap-4 lg:pl-24 md:grid-cols-2">
          {read && <Note icon={<Eye className="size-3.5" />} label="How to read it">{read}</Note>}
          {sowhat && <Note label="So what" strong>{sowhat}</Note>}
        </div>
      )}
    </section>
  )
}

function Note({ label, icon, strong, children }: { label: string; icon?: React.ReactNode; strong?: boolean; children: React.ReactNode }) {
  return (
    <div className={cn("rounded-lg p-3 text-sm", strong ? "border-l-4 border-primary bg-accent/60" : "bg-muted/60")}>
      <div className="mb-0.5 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">{icon}{label}</div>
      <div className={strong ? "text-foreground" : "text-muted-foreground"}>{children}</div>
    </div>
  )
}

/** A big number with a sentence: used inside scenes as a side panel. */
export function Fact({ value, label, color }: { value: string; label: string; color?: string }) {
  return (
    <div className="relative overflow-hidden rounded-xl border bg-card p-4 shadow-sm">
      {color && <span className="absolute inset-y-0 left-0 w-1" style={{ background: color }} />}
      <div className="text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </div>
  )
}

/** End of a chapter: the takeaway in one sentence, then the bridge that pulls the reader forward. */
export function ChapterEnd({ href, takeaway }: { href: string; takeaway?: string }) {
  const { current, prev, next } = neighbours(href)
  return (
    <section className="mt-6 border-t pt-10">
      {takeaway && (
        <div className="mx-auto mb-10 max-w-3xl text-center">
          <div className="text-xs font-medium uppercase tracking-wider text-primary">Chapter takeaway</div>
          <p className="mt-2 text-xl font-medium tracking-tight sm:text-2xl">{takeaway}</p>
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        {prev ? (
          <Link href={prev.href} className="group rounded-xl border p-4 transition hover:border-primary/40">
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground"><ArrowLeft className="size-3.5" />Back</div>
            <div className="mt-1 font-medium">{prev.kicker}: {prev.title}</div>
          </Link>
        ) : <span />}
        {next && (
          <Link href={next.href} className="group rounded-xl border border-primary/30 bg-accent/50 p-4 text-right transition hover:border-primary sm:col-start-2">
            <div className="flex items-center justify-end gap-1.5 text-xs text-primary">Next<ArrowRight className="size-3.5 transition group-hover:translate-x-0.5" /></div>
            <div className="mt-1 font-medium">{next.kicker}: {next.title}</div>
            {current.bridge && <div className="mt-1 text-sm text-muted-foreground">{current.bridge}</div>}
          </Link>
        )}
      </div>
    </section>
  )
}

/** Small swatch legend that is reused so the same colour always means the same thing. */
export function Swatches({ items, className }: { items: { label: string; color: string; ring?: boolean }[]; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground", className)}>
      {items.map((i) => (
        <span key={i.label} className="inline-flex items-center gap-1.5">
          <span className="inline-block size-2.5 rounded-full" style={i.ring ? { border: `2px solid ${i.color}` } : { background: i.color }} />{i.label}
        </span>
      ))}
    </div>
  )
}
