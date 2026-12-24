/**
 * Rows of text beside a picture or a live component, alternating sides. Each row can add a checklist, a stat and
 * a link. On phones the media sits under the text.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";
import { ArrowLink, MediaFrame, SectionHeading, type MediaFrameProps } from "@/components/ui/some-uiux/blocks/marketing/section-heading";
import { mediaSide, type MarketingAction } from "@/components/ui/some-uiux/blocks/marketing/marketing-utils";

export interface FeatureRow {
  eyebrow?: ReactNode;
  /** Titles key the list. */
  title: string;
  text: ReactNode;
  checklist?: string[];
  stat?: { value: string; label: string };
  link?: MarketingAction;
  /** Live content, or { src, srcDark, alt, aspect, video } in a lazy, fixed-aspect frame. */
  media: ReactNode | MediaFrameProps;
}

export interface FeatureSplitProps {
  rows: FeatureRow[];
  /** The side of the first row's media; the rest alternate. */
  start?: "left" | "right";
  /** Section padding: 64 / 96px (phone / desktop), or 40 / 56px inside a page or a frame. */
  spacing?: "default" | "tight";
  eyebrow?: ReactNode;
  title?: ReactNode;
  lead?: ReactNode;
  className?: string;
}

const isFrameProps = (m: unknown): m is MediaFrameProps =>
  typeof m === "object" && m !== null && !("$$typeof" in m) && ("src" in m || "video" in m);

function Check() {
  return (
    <span aria-hidden="true" className="mt-0.5 grid size-4 flex-none place-items-center rounded-full border border-border bg-card">
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="size-2.5">
        <path d="M3.5 8.5l3 3 6-7" />
      </svg>
    </span>
  );
}

export function FeatureSplit({ rows, start = "right", spacing = "default", eyebrow, title, lead, className }: FeatureSplitProps) {
  return (
    <section className={cn("px-6", spacing === "tight" ? "py-10 sm:py-14" : "py-16 sm:py-24", className)}>
      <div className="mx-auto flex max-w-6xl flex-col gap-10 sm:gap-12">
        <SectionHeading eyebrow={eyebrow} title={title} lead={lead} />
        <div className="flex flex-col gap-12 sm:gap-16">
          {rows.map((row, i) => {
            const side = mediaSide(i, start);
            return (
              <div key={row.title} className="grid items-center gap-8 md:grid-cols-2 md:gap-16">
                <div className={cn("flex min-w-0 flex-col items-start gap-4", side === "left" && "md:order-2")}>
                  {row.eyebrow && <p className="text-[14px] font-semibold">{row.eyebrow}</p>}
                  <h3 className="font-heading text-balance text-[24px] leading-8 font-semibold">{row.title}</h3>
                  <p className="text-pretty text-[16px] leading-7 text-muted-foreground">{row.text}</p>
                  {row.checklist && row.checklist.length > 0 && (
                    <ul className="mt-2 flex flex-col gap-3 text-[15px] leading-6">
                      {row.checklist.map((c) => (
                        <li key={c} className="flex items-start gap-3">
                          <Check />
                          {c}
                        </li>
                      ))}
                    </ul>
                  )}
                  {row.stat && (
                    <div className="mt-2 flex items-baseline gap-3 border-l-2 border-border pl-4">
                      <span className="text-[24px] leading-8 font-semibold tabular-nums">{row.stat.value}</span>
                      <span className="text-[14px] text-muted-foreground">{row.stat.label}</span>
                    </div>
                  )}
                  {row.link && <ArrowLink action={row.link} className="mt-2" />}
                </div>
                <div className={cn("min-w-0", side === "left" && "md:order-1")}>{isFrameProps(row.media) ? <MediaFrame {...row.media} /> : row.media}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
