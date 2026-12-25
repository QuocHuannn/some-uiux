"use client";
/** @registry part-of="template-wedding" */
/* Getting there and staying: which boat still makes it, which one takes you home, and who has a bed. */
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { DISPLAY, H2 } from "./answer";
import type { Wedding, WeddingEvent } from "./wedding-data";
import { dayLabel, homeward, outbound, stayState, type Sailing } from "./wedding-utils";

const span = (m: number) => {
  const n = Math.abs(m);
  const [h, r] = [Math.floor(n / 60), n % 60];
  return [h && `${h} h`, (r || !h) && `${r} min`].filter(Boolean).join(" ");
};

function Row({ s, says, mark }: { s: Sailing; says: string; mark: string | null }) {
  return (
    <li className={cn("grid grid-cols-[5.5rem_minmax(0,1fr)] items-baseline gap-x-4 border-t border-(--rule) py-3", !s.works && "text-(--tint-muted)")}>
      <span className={cn(DISPLAY, "text-[24px] leading-none tracking-[-0.01em] tabular-nums", !s.works && "line-through decoration-2")}>{s.time}</span>
      <span className="min-w-0 text-[15px] leading-snug">
        {says}
        {mark && <strong className="mt-1 block w-fit rounded-[3px] bg-primary px-1.5 py-0.5 text-[13.500px] font-semibold text-primary-foreground">{mark}</strong>}
      </span>
    </li>
  );
}

export function Travel({ wedding: w, events, event, onEvent }: { wedding: Wedding; events: WeddingEvent[]; event: WeddingEvent; onEvent: (id: string) => void }) {
  const t = w.travel;
  const out = outbound(w, event);
  const back = homeward(w, event);
  const what = event.name.replace(/^The /, "the ").replace(/^[A-Z](?=[a-z])/, (c) => c.toLocaleLowerCase(w.locale));
  return (
    <section id="travel" aria-labelledby="travel-title" className="scroll-mt-4 bg-(--tint)">
      <div className="mx-auto grid max-w-[90rem] gap-x-16 gap-y-10 px-5 py-16 @min-[44rem]/wed:px-10 @min-[44rem]/wed:py-20 @min-[70rem]/wed:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="min-w-0">
          <h2 id="travel-title" className={H2}>
            {t.title}
          </h2>
          <p className="mt-4 max-w-[52ch] text-[16px] leading-relaxed">{t.lead}</p>
          <dl className="mt-8 grid gap-5 @min-[44rem]/wed:grid-cols-3 @min-[70rem]/wed:grid-cols-1">
            {t.legs.map((l) => (
              <div key={l.title}>
                <dt className="text-[15px] font-semibold">{l.title}</dt>
                <dd className="mt-1 max-w-[48ch] text-[15px] leading-relaxed">{l.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="min-w-0">
          {events.length > 1 && <SegmentedControl aria-label={`${t.vehicles} for`} value={event.id} onValueChange={onEvent} options={events.map((e) => ({ value: e.id, label: e.tab }))} className="bg-(--tint-deep)" />}
          <p className="mt-4 text-[15px]">
            {event.name} starts at {event.start} on {dayLabel(event.day, w.locale)}, {event.walk} minutes on foot from {t.landing}. {w.clock.replace(/^./, (c) => c.toLocaleUpperCase(w.locale))}.
          </p>
          <div className="mt-6 grid gap-x-12 gap-y-10 @min-[44rem]/wed:grid-cols-2">
            <div className="min-w-0">
              <h3 className="mb-3 text-[15px] font-semibold">
                {t.from} to {t.to}
              </h3>
              <ul className="border-b border-(--rule)">
                {out.map((s) => (
                  <Row key={s.time} s={s} mark={s.last ? `Last one for ${what}` : null} says={s.spare < 0 ? `${t.lands} ${s.lands}, ${span(s.spare)} too late` : s.works ? `${t.lands} ${s.lands}, ${span(s.spare)} to spare` : `${t.lands} ${s.lands}, too close to count on`} />
                ))}
              </ul>
            </div>
            <div className="min-w-0">
              <h3 className="mb-3 text-[15px] font-semibold">
                {t.to} to {t.from}
              </h3>
              <ul className="border-b border-(--rule)">
                {back.map((s) => (
                  <Row key={s.time} s={s} mark={s.last ? "Last one home" : null} says={s.spare < 0 ? `${t.lands} ${s.lands}. You’d leave ${span(s.spare)} before the end` : `${t.lands} ${s.lands}. You can stay to the end`} />
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function Stays({ wedding: w, today }: { wedding: Wedding; today: string | null }) {
  const s = w.stays;
  return (
    <section id="stay" aria-labelledby="stay-title" className="mx-auto max-w-[90rem] scroll-mt-4 px-5 py-16 @min-[44rem]/wed:px-10 @min-[44rem]/wed:py-20">
      <div className="grid gap-x-16 gap-y-8 @min-[70rem]/wed:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
        <div className="min-w-0">
          <h2 id="stay-title" className={H2}>
            {s.title}
          </h2>
          <p className="mt-4 max-w-[52ch] text-[16px] leading-relaxed">{s.lead}</p>
          <p className="mt-5 max-w-[52ch] text-[16px] leading-relaxed">
            When you book, say <strong className="font-semibold">“{s.say}”</strong>.
          </p>
          <CopyButton value={s.say} label="Copy the words" className="mt-3" />
        </div>
        <ul className="min-w-0">
          {s.list.map((x) => {
            const is = stayState(x, today);
            const date = "until" in is ? dayLabel(is.until, w.locale, { day: "numeric", month: "long" }).replace(" ", "\u00a0") : "";
            const says =
              is.is === "full"
                ? "Full"
                : is.is === "open"
                  ? "Room for everyone"
                  : is.is === "lapsed"
                    ? `We held rooms until ${date}. Ask anyway`
                    : `${x.held?.rooms} held for us until ${date}`;
            return (
              <li key={x.name} className="grid gap-x-8 gap-y-2 border-t border-border py-5 last:border-b @min-[44rem]/wed:grid-cols-[minmax(0,1fr)_12rem_14rem]">
                <div className="min-w-0">
                  <h3 className={cn(DISPLAY, "text-[20px] leading-tight tracking-[-0.01em]", is.is === "full" && "text-muted-foreground")}>{x.name}</h3>
                  <p className="mt-1 max-w-[48ch] text-[15px] leading-relaxed text-muted-foreground">{x.line}</p>
                </div>
                <div className="text-[15px] leading-relaxed">
                  <p className="font-semibold">{x.price}</p>
                  <p className="text-muted-foreground">{x.far}</p>
                </div>
                <div className="text-[15px] leading-relaxed">
                  <p className={cn(is.is === "held" && is.days <= 14 && "font-semibold text-(--alarm)", is.is === "full" && "text-muted-foreground")}>{says}</p>
                  {is.is !== "full" && (
                    <a href={x.phoneHref} className={cn("rounded-sm font-medium underline underline-offset-4", focusRing)}>
                      {x.phone}
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
