"use client";
/** @registry part-of="template-job-board" */

/**
 * JobPanel: one job, beside the list or over it. The shift hour by hour with the trams and the sunrise in it, the pay
 * added up in the open, what they ask and what they teach. The same panel holds the application, the sent state, and a
 * job that has closed with the open ones most like it.
 */
import type { RefObject } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Button } from "@/components/ui/some-uiux/button";
import { ConfirmPopover } from "@/components/ui/some-uiux/confirm-popover/confirm-popover";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { ApplyForm } from "./apply";
import type { Board, Job } from "./job-board-data";
import { daysLabel, following, hoursOf, lengthLabel, money, payOf, postedLabel, shiftsAWeek, type Application, type Axis, type Sent } from "./job-board-utils";
import { NightBar } from "./night-bar";

export const Flag = ({ filled }: { filled: boolean }) => (
  <svg viewBox="0 0 16 16" fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 2.5h8v11L8 10.5l-4 3z" />
  </svg>
);
const Glyph = ({ d }: { d: string }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export interface JobPanelProps {
  board: Board;
  job: Job;
  axis: Axis;
  /** Where it stands in the list: "3 of 14". Null when the list does not show it. */
  position: string | null;
  onPrevious: (() => void) | null;
  onNext: (() => void) | null;
  onClose: () => void;
  saved: boolean;
  onSave: () => void;
  mode: "read" | "apply";
  onMode: (m: "read" | "apply") => void;
  draft: Application | undefined;
  onDraft: (a: Application) => boolean;
  onDiscard: () => void;
  sent: Sent | undefined;
  onSend: (a: Application, cv: File | null) => void;
  /** It is on its way, or came back with this. Kept above the panel, so leaving the job does not lose it. */
  sending: boolean;
  failure: string | null;
  onWithdraw: () => Promise<void>;
  /** Open jobs most like this one, for when it is closed or sent. */
  alike: Job[];
  hrefOf: (id: string) => string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  display: string;
}

export function JobPanel({ headingRef, ...p }: JobPanelProps) {
  const { board: b, job: j, axis, display } = p;
  const applying = p.mode === "apply" && !j.closed && !p.sent;
  const pay = payOf(j, axis);
  const [s, e] = hoursOf(j, axis);
  const h3 = cn(display, "text-[20px] leading-tight");
  const area = b.areas.find((x) => x.id === j.area)?.label;
  // The city's moments fall between the lines of the shift.
  const line = [
    ...j.shift.map(([time, what]) => ({ time, what, at: following(time, s), mark: false })),
    ...b.marks.map((m) => ({ time: m.at, what: m.label, at: following(m.at, s), mark: true })).filter((m) => m.at > s && m.at < e),
  ].sort((x, y) => x.at - y.at || Number(x.mark) - Number(y.mark));

  const others = p.alike.length > 0 && (
    <section aria-label="Open jobs like it">
      <h3 className={h3}>Open, and a lot like it</h3>
      <ul className="mt-2">
        {p.alike.map((x) => (
          <li key={x.id} className="border-t border-border first:border-t-0">
            <a href={p.hrefOf(x.id)} className={cn("group flex items-baseline justify-between gap-4 rounded-[2px] py-3 text-[15px]", focusRing)}>
              <span>
                <span className="font-semibold underline-offset-4 group-hover:underline">{x.title}</span>
                <span className="block text-muted-foreground">
                  {x.start} to {x.end}, {b.areas.find((y) => y.id === x.area)?.label}
                </span>
              </span>
              <span className={cn(display, "text-[18px] tabular-nums")}>{money(payOf(x, axis).hour, b)}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="flex min-h-full flex-col">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-2 @min-[34rem]/jp:px-6">
        {applying ? (
          <Button variant="ghost" icon={<Glyph d="M9.5 3.5 5 8l4.5 4.5" />} onClick={() => p.onMode("read")}>
            Back to the job
          </Button>
        ) : (
          <div className="flex items-center gap-1">
            <Button variant="ghost" icon={<Glyph d="M3.5 10 8 5.5l4.5 4.5" />} aria-label="Previous job" disabled={!p.onPrevious} onClick={() => p.onPrevious?.()} />
            <Button variant="ghost" icon={<Glyph d="M3.5 6 8 10.5 12.5 6" />} aria-label="Next job" disabled={!p.onNext} onClick={() => p.onNext?.()} />
            <span className="pl-1 text-[14px] text-muted-foreground tabular-nums">{p.position ?? "Not in this list"}</span>
          </div>
        )}
        <Button variant="ghost" icon={<Glyph d="m4 4 8 8M12 4l-8 8" />} aria-label="Close" onClick={p.onClose} />
      </div>

      <div className="grid flex-1 content-start gap-8 px-4 pt-6 pb-8 @min-[34rem]/jp:px-6">
        {applying ? (
          <ApplyForm key={j.id} board={b} job={j} draft={p.draft} onDraft={p.onDraft} onDiscard={p.onDiscard} onSend={p.onSend} busy={p.sending} failure={p.failure} headingRef={headingRef} display={display} />
        ) : (
          <>
            {p.sent && (
              <section aria-label="Your application" className="grid gap-4 bg-(--tape) p-5 text-(--tape-ink)">
                <h2 ref={headingRef} tabIndex={-1} className={cn(display, "rounded-[2px] text-[30px] leading-[1.05] outline-none")}>
                  Sent, {p.sent.name.split(/\s+/)[0]}.
                </h2>
                <p className="text-[15px] leading-relaxed">
                  {j.reader.name} has it. In their words: “{j.reader.says}” Your reference is <span className="font-semibold tabular-nums">{p.sent.reference}</span>.
                </p>
              </section>
            )}
            {j.closed && (
              <section aria-label="This job has closed" className="grid gap-3 border-2 border-dashed border-foreground/50 p-5">
                <p className={cn(display, "text-[24px] leading-tight")}>{j.closed.on}</p>
                <p className="text-[15px] leading-relaxed">
                  {j.closed.why} {p.sent ? "" : `You cannot apply any more. ${b.closedNote ?? ""}`}
                </p>
                {p.draft && !p.sent && (
                  <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 text-[15px]">
                    <span>Your draft is still here.</span>
                    <CopyButton value={p.draft.text} label="Copy what you wrote" />
                  </div>
                )}
              </section>
            )}

            <header>
              <h2 ref={p.sent ? undefined : headingRef} tabIndex={-1} className={cn(display, "rounded-[2px] text-[34px] leading-[1.02] text-balance outline-none @min-[34rem]/jp:text-[40px]")}>
                {j.title}
              </h2>
              <p className="mt-2 text-[16px]">
                {j.employer}, {area}
                <span className="block text-muted-foreground">{j.where}</span>
                <span className="mt-1 block text-[14px] text-muted-foreground">Put up {postedLabel(j.posted, b.locale)}</span>
              </p>
              <p className="mt-5 text-[20px] leading-snug text-pretty">{j.line}</p>
              <p className="mt-3 max-w-[62ch] text-[16px] leading-relaxed text-pretty">{j.about}</p>
            </header>

            <section aria-label="The hours">
              <h3 className={h3}>
                {j.start} to {j.end}, {lengthLabel(e - s)}
              </h3>
              <p className="mt-1 text-[15px] text-muted-foreground">
                {daysLabel(j)}. {j.unpaid ? `${lengthLabel(j.unpaid)} of it is an unpaid break.` : "Breaks are paid."}
              </p>
              <NightBar board={b} job={j} axis={axis} className="mt-4" />
              <ol className="mt-4 text-[16px] leading-relaxed">
                {line.map((x) => (
                  <li key={`${x.time}${x.what}`} className={cn("grid grid-cols-[4.25rem_minmax(0,1fr)] gap-x-3", x.mark ? "text-[14px] text-muted-foreground" : "")}>
                    <span className={cn("py-1.5 tabular-nums", !x.mark && "font-semibold")}>{x.time}</span>
                    <span className={cn("border-l-[5px] py-1.5 pl-4 text-pretty", x.mark ? "border-dotted border-foreground/40" : j.closed ? "border-muted" : "border-(--tape-line)")}>{x.what}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-label="The pay">
              <h3 className={h3}>{money(pay.hour, b)} an hour, all counted</h3>
              <dl className="mt-3 text-[16px]">
                {[
                  [`${money(j.base, b)} for ${lengthLabel(pay.paidHours * 60)}`, money(j.base * pay.paidHours, b)],
                  ...(j.extra ? [[`${Math.round(j.extra.share * 100)}% on top, ${j.extra.from} to ${j.extra.to}`, money(j.base * j.extra.share * pay.extraHours, b)]] : []),
                  [`One ${b.shift[0]}`, money(pay.hour * pay.paidHours, b)],
                  [`A week, ${"fixed" in j.days ? shiftsAWeek(j) : `about ${shiftsAWeek(j)}`} ${b.shift[1]}`, money(pay.week, b, 0)],
                ].map(([k, v], i, all) => (
                  <div key={k} className={cn("flex justify-between gap-4 border-b border-border py-2", i >= all.length - 2 && "font-semibold")}>
                    <dt>{k}</dt>
                    <dd className="tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-2 text-[14px] text-muted-foreground">{j.contract}. Before tax.</p>
            </section>

            <section aria-label="What it takes" className="grid gap-6 @min-[34rem]/jp:grid-cols-2">
              <div>
                <h3 className={h3}>You bring</h3>
                <ul className="mt-2 grid gap-1.5 text-[16px] leading-snug">
                  {j.must.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className={h3}>They teach</h3>
                <ul className="mt-2 grid gap-1.5 text-[16px] leading-snug">
                  {j.learn.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              </div>
            </section>
            <section aria-label="Getting there and home">
              <h3 className={h3}>There and home</h3>
              <p className="mt-2 max-w-[60ch] text-[16px] leading-relaxed text-pretty">{j.travel}</p>
            </section>
            {(j.closed || p.sent) && others}
          </>
        )}
      </div>

      {!applying && (
        <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-border bg-card px-4 py-3 @min-[34rem]/jp:px-6">
          {p.sent ? (
            <ConfirmPopover title="Take it back?" description={`${j.reader.name} is told you are no longer interested.`} confirmLabel="Take it back" cancelLabel="Leave it" pendingLabel="Telling them" doneLabel="Taken back" resultDuration={500} side="top" onConfirm={p.onWithdraw}>
              Take the application back
            </ConfirmPopover>
          ) : j.closed ? (
            <span className="text-[15px] text-muted-foreground">No longer open</span>
          ) : (
            <Button size="lg" onClick={() => p.onMode("apply")} className="min-w-36">
              {p.draft ? "Go on with your draft" : "Apply"}
            </Button>
          )}
          <Button variant="secondary" size="lg" aria-pressed={p.saved} icon={<Flag filled={p.saved} />} onClick={p.onSave}>
            {p.saved ? "Saved" : "Save"}
          </Button>
          {!p.sent && !j.closed && (
            <span className="ml-auto text-[14px] text-muted-foreground">
              {j.places} {j.places === 1 ? "place" : "places"}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
