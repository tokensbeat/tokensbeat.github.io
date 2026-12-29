/**
 * The parts the product pages are built from, after v4's site components (the earlier Vue site): the beat line, a
 * page's hero, a section and its head, feature cells, lines with icons and the closing band, in the site's type and
 * colours (src/styles/frame.css, theme.css).
 *
 * A "night" slab is the night's paper inside the page (data-theme="dark" on the element): it stays dark on light paper
 * and sits a step above the paper at night.
 */
import type { ReactNode } from "react";
import { ArrowRight, ArrowUpRight, type LucideIcon } from "lucide-react";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/s1lin/button";
import { cn } from "@/components/s1lin/cn";

/* ------------------------------------------------------------------ small */

/** The beat: a flat line with one pulse. Decorative; it marks what we keep running. */
export function BeatLine({ animated = true, className }: { animated?: boolean; className?: string }) {
  const d = "M0 20 H250 L262 20 L270 8 L280 34 L292 2 L302 30 L310 20 H600";
  return (
    <svg className={cn("h-beat", animated && "is-animated", className)} viewBox="0 0 600 40" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path className="h-beat__base" d={d} />
      <path className="h-beat__pulse" d={d} pathLength={100} />
    </svg>
  );
}

const isExternal = (href: string) => /^https?:\/\//.test(href);

/** A link in words with an arrow: on this site an arrow right, to another site an arrow up and out. */
export function More({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const Icon = isExternal(href) ? ArrowUpRight : ArrowRight;
  return (
    <a className={cn("h-more", className)} href={href}>
      {children}
      <Icon className="h-more__icon" aria-hidden="true" focusable="false" />
    </a>
  );
}

/** A button that is a link: "go" for the one thing to do (with an arrow), "plain" beside it; "sm" on a plate. */
export function LinkButton({
  href,
  variant = "plain",
  size,
  arrow = variant === "go",
  children,
  className,
}: {
  href: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  arrow?: boolean;
  children: ReactNode;
  className?: string;
}) {
  const Icon = isExternal(href) && !href.startsWith("https://console.tokensbeat.com") ? ArrowUpRight : ArrowRight;
  return (
    <Button href={href} variant={variant} size={size} className={cn("h-btn", className)}>
      {children}
      {arrow && <Icon className="h-btn__icon" aria-hidden="true" focusable="false" />}
    </Button>
  );
}

/* ------------------------------------------------------------------ page structure */

/** A page's opening: eyebrow, the page's one h1, the lead, what to do, a note, and a picture beside. */
export function PageHero({
  id,
  eyebrow,
  title,
  lead,
  note,
  actions,
  visual,
}: {
  id: string;
  eyebrow: string;
  title: string;
  lead: string;
  note?: string;
  actions?: ReactNode;
  visual?: ReactNode;
}) {
  return (
    <section className="h-hero" aria-labelledby={id}>
      <div className={cn("h-wrap h-hero__grid", visual && "has-visual")}>
        <div className="h-hero__copy">
          <p className="h-eyebrow">
            <span>{eyebrow}</span>
          </p>
          <h1 id={id} className="h-h1">
            {title}
          </h1>
          <p className="h-lead">{lead}</p>
          {actions && <div className="h-actions">{actions}</div>}
          {note && <p className="h-small h-hero__note">{note}</p>}
        </div>
        {visual && <div className="h-hero__visual">{visual}</div>}
      </div>
      <div className="h-wrap">
        <BeatLine className="h-hero__beat" />
      </div>
    </section>
  );
}

/** A section of a page, named by its h2 (`id`); `band` sets it on the second paper, the width of the page. */
export function Section({ id, band = false, className, children }: { id: string; band?: boolean; className?: string; children: ReactNode }) {
  return (
    <section className={cn("h-section", band && "h-band", className)} aria-labelledby={id}>
      <div className="h-wrap">{children}</div>
    </section>
  );
}

/** A section's head: the eyebrow over the title, the lead beside it on a wide page. */
export function SectionHead({ id, eyebrow, title, lead, stacked = false }: { id: string; eyebrow: string; title: string; lead?: string; stacked?: boolean }) {
  return (
    <div className={cn("h-section-head", stacked && "is-stacked", !lead && "is-bare")}>
      <div>
        <p className="h-eyebrow">
          <span>{eyebrow}</span>
        </p>
        <h2 id={id} className="h-h2">
          {title}
        </h2>
      </div>
      {lead && <p className="h-lead">{lead}</p>}
    </div>
  );
}

export interface Cell {
  id: string;
  title: string;
  body: string;
  href?: string;
  linkLabel?: string;
}

/** Feature cells: a grid of framed cells, each a title, words and a link. */
export function FeatureCells({ items, columns = 3 }: { items: Cell[]; columns?: 2 | 3 | 4 }) {
  return (
    <ul className="h-cells" data-cols={columns}>
      {items.map((item) => (
        <li key={item.id} className="h-cell" data-cell={item.id}>
          <h3 className="h-h3">{item.title}</h3>
          <p className="h-body">{item.body}</p>
          {item.href && (
            <More href={item.href} className="h-cell__more">
              {item.linkLabel}
              <span className="h-visually-hidden">: {item.title}</span>
            </More>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Lines, each with an icon: what a part does, how it is guarded, what to know. */
export function Lines({ items, icon: Icon }: { items: string[]; icon: LucideIcon }) {
  return (
    <ul className="h-lines">
      {items.map((line) => (
        <li key={line}>
          <Icon className="h-lines__icon" aria-hidden="true" focusable="false" />
          <span>{line}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * The closing band: the last thing to do, on the brand's jade. `aside` is a column of its own beside the words,
 * running to the plate's edges (a product page's art), and is decorative: hidden from screen readers.
 */
export function CtaBand({ id, title, lead, aside, children }: { id: string; title: ReactNode; lead?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className={cn("h-cta", aside != null && "h-cta--aside")} aria-labelledby={id}>
      <div className="h-wrap">
        <div className="h-cta__plate">
          <div className="h-cta__words">
            <BeatLine className="h-cta__beat" />
            <h2 id={id} className="h-cta__title">
              {title}
            </h2>
            {lead && <p className="h-cta__lead">{lead}</p>}
            <div className="h-actions">{children}</div>
          </div>
          {aside != null && (
            <div className="h-cta__aside" aria-hidden="true">
              {aside}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
