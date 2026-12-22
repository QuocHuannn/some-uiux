import { SaveButton } from "@/components/docs/gallery-saved";
import { NextLink } from "@/components/docs/next-link";
import { PicFallback, Thumb } from "@/components/landing/wall/thumb";
import { cn } from "@/lib/utils";

/** What a template's card shows (a TemplateItem of src/lib/templates.ts has all of it). */
export interface TemplateCardItem {
  slug: string;
  title: string;
  line: string;
  category: string;
  isNew: boolean;
  n: number | null;
}

/** How wide a card is drawn on /templates: half the column beside the kinds, half the page on a tablet, all of a phone. */
const SIZES = "(min-width: 1440px) 545px, (min-width: 1024px) 40vw, (min-width: 640px) 48vw, 100vw";

/**
 * A template as a large picture with its name, what it is for, and a way to open it alone. The name is the card's one
 * link (its hit area is the whole card); Save and Live sit above it, and come after it for the keyboard and screen readers
 * (the picture is drawn first by `order`). `heading`: the name's level under the page's
 * headings. `priority`: on the first screen, so its picture loads with the page. `wide`: a kind's only template, across both columns with
 * its description beside the picture, so half the row is not left empty. Renders on the server and the client.
 */
export function TemplateCard({ item, heading: Heading = "h3", priority = false, wide = false, className }: { item: TemplateCardItem & { description?: string }; heading?: "h2" | "h3"; priority?: boolean; wide?: boolean; className?: string }) {
  const { slug, title, line, category, isNew, n, description } = item;
  return (
    <li className={cn("group/card relative flex min-w-0 flex-col gap-3", wide && "sm:col-span-2 sm:grid sm:grid-cols-2 sm:items-center sm:gap-6", className)}>
      <div className="flex items-start justify-between gap-4 px-0.5">
        <div className="min-w-0">
          <Heading className="flex items-center gap-2 text-[15px] leading-6 font-medium">
            <NextLink
              href={`/docs/${slug}`}
              className="min-w-0 truncate outline-none after:absolute after:inset-0 after:rounded-xl focus-visible:after:outline-solid focus-visible:after:outline-2 focus-visible:after:outline-offset-4 focus-visible:after:outline-ring"
            >
              {title}
            </NextLink>
            {isNew && <span className="flex-none rounded-full bg-emerald-500/12 px-1.5 text-[11px] leading-[18px] font-semibold text-emerald-700 dark:text-emerald-300">New</span>}
          </Heading>
          <p className="line-clamp-2 text-[13.5px] leading-snug text-muted-foreground">{line}</p>
          {wide && description && <p className="mt-3 line-clamp-5 max-w-[56ch] text-[13.5px] leading-relaxed text-muted-foreground max-sm:hidden">{description}</p>}
        </div>
        {n !== null && (
          <a
            href={`/preview/${slug}/${n}`}
            target="_blank"
            rel="noopener"
            className="relative z-10 inline-flex h-8 flex-none items-center gap-1.5 rounded-lg border bg-background px-2.5 text-[12.5px] font-medium transition-colors duration-(--su-dur-fast) hover:bg-muted focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:h-11 pointer-coarse:px-3.5"
          >
            Live
            <span className="sr-only"> preview of {title} (opens a new tab)</span>
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-3.5 text-muted-foreground">
              <path d="M5.5 4.5h6v6M11.5 4.5l-7 7" />
            </svg>
          </a>
        )}
      </div>
      <div className="relative order-first">
        <div className="overflow-hidden rounded-xl border bg-card transition-[border-color,box-shadow] duration-(--su-dur) ease-(--su-ease-out) group-hover/card:border-foreground/25 group-hover/card:shadow-[0_18px_40px_-22px_rgb(0_0_0/0.35)] motion-reduce:transition-none dark:group-hover/card:shadow-[0_18px_40px_-18px_rgb(0_0_0/0.8)]">
          {n === null ? (
            <div aria-hidden="true" className="aspect-[16/10]">
              <PicFallback category={category} shape="page" />
            </div>
          ) : (
            <Thumb slug={slug} n={n} small sizes={SIZES} priority={priority} fallback={<PicFallback category={category} shape="page" />} className="aspect-[16/10]" />
          )}
        </div>
        <SaveButton slug={slug} title={title} className="absolute top-2.5 right-2.5 z-10 opacity-0 group-hover/card:opacity-100 focus-visible:opacity-100 aria-pressed:opacity-100 pointer-coarse:size-11 pointer-coarse:opacity-100" />
      </div>
    </li>
  );
}
