import Link from "next/link";
import { ReleaseReel } from "@/app/docs/whats-new/release-reel";
import { ArrowLink } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import type { ReleaseTeaser as Release } from "../data";
import { BEZEL_INNER, BEZEL_OUTER, CONTAINER, FOCUS, Section, SECTION_CONTINUES } from "../section";
import { Atmosphere } from "./atmosphere";

const chip = `inline-flex h-8 items-center gap-1.5 rounded-full border bg-background/80 px-3 text-[13px] transition-[border-color,background-color,translate] duration-(--su-dur-fast) ease-(--su-ease-out) hover:-translate-y-px hover:border-foreground/25 hover:bg-muted/50 ${FOCUS}`;

/**
 * The newest release: version, date, its title, how many items it added, where they went (the categories, AI ones
 * first), and the new items themselves in the same swipeable, keyboard-reachable reel as What’s new. No changelog
 * prose here.
 */
export function ReleaseSection({ release }: { release?: Release }) {
  if (!release) return null;
  const line = `${release.count} new ${release.count === 1 ? "item" : "items"}.`;
  return (
    <Section id="whats-new" labelledBy="release-h" className={`isolate ${SECTION_CONTINUES}`}>
      <Atmosphere tone="plain" seam={false} />
      <div className={CONTAINER}>
        <div className={BEZEL_OUTER}>
          <div className={`${BEZEL_INNER} relative isolate`}>
            <span aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(60%_80%_at_0%_100%,color-mix(in_oklab,var(--su-accent,#7c6cff)_10%,transparent),transparent_70%)]" />
            <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-12 lg:px-12 lg:pt-12">
              <div className="flex flex-col gap-3">
                <p className="inline-flex w-fit items-center gap-2 rounded-full bg-[color-mix(in_oklab,var(--su-accent,#7c6cff)_12%,transparent)] px-3 py-1 text-[12px] font-semibold tracking-[0.12em] text-[color-mix(in_oklab,var(--su-accent,#7c6cff)_75%,var(--foreground))] uppercase">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-[color:var(--su-accent,#7c6cff)] shadow-[0_0_0_3px_color-mix(in_oklab,var(--su-accent,#7c6cff)_22%,transparent)]" />
                  What’s new
                </p>
                <p className="text-[56px] leading-none font-semibold tracking-[-0.05em] tabular-nums sm:text-[72px]">v{release.version}</p>
                <p className="text-[13.5px] text-muted-foreground">
                  <time dateTime={release.iso}>{release.date}</time>
                </p>
              </div>
              <div className="min-w-0">
                <h2 id="release-h" className="text-balance text-[26px] leading-9 font-semibold tracking-[-0.02em] sm:text-[32px] sm:leading-10">
                  {release.title}
                </h2>
                <p className="mt-3 text-[15.5px] leading-relaxed text-muted-foreground">{line}</p>
                {release.areas.length > 0 && (
                  <ul className="mt-6 flex flex-wrap gap-2" aria-label="Categories with new items">
                    {release.areas.map((a) => (
                      <li key={a.id}>
                        <Link href={a.href} className={chip}>
                          {a.label}
                          <span className="text-[12px] text-muted-foreground tabular-nums">+{a.count}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
                <ArrowLink action={{ label: "Read what’s new", href: "/docs/whats-new" }} className="mt-7" />
              </div>
            </div>
            {release.pics.length > 0 && (
              <div className="px-6 pb-6 sm:px-10 sm:pb-10 lg:px-12">
                <ReleaseReel
                  label={`New in v${release.version}`}
                  total={release.count}
                  items={release.pics.map((p) => ({ slug: p.slug, title: p.title, description: "", category: p.category, isNew: true, n: p.n }))}
                />
              </div>
            )}
          </div>
        </div>
      </div>
    </Section>
  );
}
