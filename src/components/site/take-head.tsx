import type { ReactNode } from "react";
import { NextLink } from "@/components/docs/next-link";
import { cn } from "@/lib/utils";
import { Icon, type IconName } from "./icons";
import { nameVars, type NameFit } from "./thing";

export interface HeadProps {
  /** Where it is: Library, its category. */
  crumbs: { label: string; href: string }[];
  prev?: { href: string; title: string } | null;
  next?: { href: string; title: string } | null;
  /** Its place among its neighbours: [22, 62]. */
  place?: [number, number];
  title: string;
  /** nameFit(title) of src/lib/grounds.ts. */
  name: NameFit;
  /** One sentence on what it is. */
  what: ReactNode;
}
export interface TakeHeadProps extends HeadProps {
  /** The card that takes it: <TakeIt>, or a page's own in a `.site-take`. */
  take: ReactNode;
  /** What can be put on show: <Choices>. */
  examples?: ReactNode;
  /** What can be done with the demo: <Tool>s. */
  tools?: ReactNode;
  /** The demo, as wide as the page. */
  children: ReactNode;
  className?: string;
}

/** Where it is, its name and a sentence: the left half of TakeHead, for a page that places the card itself. */
export function Head({ crumbs, prev, next, place, title, name, what }: HeadProps) {
  return (
    <div className="site-top-words">
      <nav aria-label="Where this is" className="site-crumb">
        <ol>
          {crumbs.map((c) => (
            <li key={c.href}>
              <NextLink href={c.href}>{c.label}</NextLink>
            </li>
          ))}
        </ol>
        {(prev || next) && (
          <span className="site-near">
            {prev && (
              <NextLink href={prev.href} aria-label={`Previous: ${prev.title}`} className="site-btn max-[719px]:hidden!" data-small="" data-quiet="">
                <Icon name="left" />
                Previous
              </NextLink>
            )}
            {place && (
              <span className="max-[719px]:hidden">
                {place[0]} of {place[1]}
              </span>
            )}
            {next && (
              <NextLink href={next.href} aria-label={`Next: ${next.title}`} className="site-btn max-w-[260px]" data-small="" data-quiet="">
                {/* Its name where the line surely has room for it. */}
                <span className="truncate">
                  Next<span className="hidden min-[1380px]:inline">: {next.title}</span>
                </span>
                <Icon name="right" />
              </NextLink>
            )}
          </span>
        )}
      </nav>
      <div className="site-fit">
        <h1 className="site-name" style={nameVars(name)}>
          {title}
        </h1>
      </div>
      <p className="site-what">{what}</p>
    </div>
  );
}

/**
 * The first screen of everything that can be taken: an item, a template, a kit, a flow. Always the same places: where it is,
 * its name and a sentence on the left, the card that takes it on their right, then the examples and the tools in one row,
 * then the demo over the whole width. On a phone: name, sentence, examples, demo, tools, card. Put it in an element with a
 * ground (`.site-g`); it has no colour of its own.
 */
export function TakeHead({ take, examples, tools, children, className, ...head }: TakeHeadProps) {
  return (
    <div className={cn("site-top", className)}>
      <Head {...head} />
      <div className="site-top-take">{take}</div>
      {(examples || tools) && (
        <div className="site-top-row">
          <div className="site-top-examples">{examples}</div>
          {tools && <div className="site-top-tools">{tools}</div>}
        </div>
      )}
      <div className="site-top-demo">{children}</div>
    </div>
  );
}

/** One of several to show: the examples of an item, the screens of a kit, the steps of a flow. Chips that look pressable. */
export function Choices<T extends string | number>({ label, items, value, onChange }: { /** What they are, for a screen reader: "Examples". */ label: string; items: { id: T; title: string }[]; value: T; onChange: (id: T) => void }) {
  return (
    <div className="site-choices" role="group" aria-label={label}>
      {items.map((x) => (
        <button key={x.id} type="button" aria-pressed={x.id === value} onClick={() => x.id !== value && onChange(x.id)}>
          {x.title}
        </button>
      ))}
    </div>
  );
}

/** A tool beside the examples: an icon and its word. A link with `href` (a new tab), else a button. */
export function Tool({ icon, label, hint, href, on, onClick, className }: { icon: IconName; label: string; /** What it does, when the word alone does not say it. */ hint?: string; href?: string; /** It is a switch, and on. */ on?: boolean; onClick?: () => void; className?: string }) {
  const inside = (
    <>
      <Icon name={icon} />
      {label}
    </>
  );
  const shared = { className: cn("site-btn", className), "data-small": "", "data-quiet": "", "data-tip": hint, "aria-description": hint };
  return href ? (
    <a href={href} target="_blank" rel="noopener" {...shared}>
      {inside}
    </a>
  ) : (
    <button type="button" aria-pressed={on} onClick={onClick} {...shared}>
      {inside}
    </button>
  );
}
