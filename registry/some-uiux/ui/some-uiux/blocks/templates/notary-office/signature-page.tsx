"use client";
/** @registry part-of="template-notary-office" */
/**
 * The last page of the paper: a line for everybody who has to be there, with what each of them brings, and the date line.
 * The lines themselves stay empty. Nobody signs at home.
 */
import { useId, type CSSProperties, type ReactNode, type Ref } from "react";
import { cn, focusRing } from "@/lib/some-uiux/utils";
import { Checkbox } from "@/components/ui/some-uiux/checkbox";
import type { Act, Office, Signer } from "./notary-office-data";
import { datedText, keyOf, needed, type Plan } from "./notary-office-utils";
import { Seal } from "./seal";

/** Tab colours, by the order of the lines. The people who work here have a quiet one. */
const TABS = ["var(--tab-1)", "var(--tab-2)", "var(--tab-3)", "var(--tab-4)"];

function Tab({ children, color }: { children: ReactNode; color: string }) {
  return (
    <span className="pointer-events-none absolute top-6 -end-8 flex items-center text-[14px] leading-none font-semibold text-(--tab-ink) drop-shadow-[0_1px_1px_rgb(0_0_0/0.22)] @min-[48rem]/desk:-end-20 @min-[48rem]/desk:text-[15px]" style={{ "--c": color } as CSSProperties}>
      <span aria-hidden="true" className="h-8 w-4 bg-(--c) [clip-path:polygon(0_50%,100%_0,100%_100%)] rtl:-scale-x-100 @min-[48rem]/desk:h-9 @min-[48rem]/desk:w-5" />
      <span className="flex h-8 items-center bg-(--c) ps-1 pe-3 @min-[48rem]/desk:h-9 @min-[48rem]/desk:min-w-24 @min-[48rem]/desk:ps-2">{children}</span>
    </span>
  );
}

export interface SignaturePageProps {
  office: Office;
  act: Act;
  plan: Plan;
  /** Things that are ready, by `keyOf`. */
  ready: ReadonlySet<string>;
  onReady: (key: string, on: boolean) => void;
  names: Record<string, string>;
  onName: (signer: Signer, name: string) => void;
  /** The day and time on the date line, once there is one. */
  slot: { day: string; from: string } | null;
  /** The visit is booked, so names are not changed here any more. */
  booked: boolean;
  onDate: () => void;
  heading: Ref<HTMLHeadingElement>;
}

export function SignaturePage({ office, act, plan, ready, onReady, names, onName, slot, booked, onDate, heading }: SignaturePageProps) {
  const id = useId();
  const needs = needed(act, plan);
  const have = needs.filter((n) => ready.has(n.key)).length;
  let color = 0;
  return (
    <article aria-labelledby={`${id}-title`} className="su-sheet relative rounded-[2px] bg-(--paper) px-5 pt-7 pb-6 text-(--paper-ink) @min-[48rem]/desk:px-12 @min-[48rem]/desk:pt-10 @min-[48rem]/desk:pb-10">
      <h2 id={`${id}-title`} ref={heading} tabIndex={-1} className="font-(family-name:--su-display) text-[26px] leading-[1.1] font-bold text-balance outline-none @min-[48rem]/desk:text-[34px]">
        {act.title}
      </h2>
      <p className="mt-3 max-w-[58ch] text-[15.5px] leading-relaxed text-(--paper-soft)">{act.about}</p>
      <p className="mt-6 max-w-[52ch] border-t border-(--rule) pt-5 text-[17px] leading-relaxed">{act.attest}</p>

      <ul aria-label="Who has to be there" className="mt-2">
        {plan.signers.map((s) => {
          const guest = s.who === "guest";
          const tab = guest ? TABS[color++ % TABS.length]! : "var(--tab-office)";
          return (
            <li key={s.id} className="relative grid gap-x-10 gap-y-4 py-5 @min-[48rem]/desk:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] @min-[48rem]/desk:pe-14">
              <Tab color={tab}>{s.tab}</Tab>
              <div className="min-w-0 pe-20 @min-[48rem]/desk:pe-0">
                {s.signs !== false && (
                  <div aria-hidden="true" className="flex h-11 items-end border-b-[1.5px] border-(--paper-ink) pb-1.5">
                    <svg viewBox="0 0 12 12" className="size-3 text-(--paper-soft)" fill="none" stroke="currentColor" strokeWidth="1.6">
                      <path d="M1 1l10 10M11 1 1 11" />
                    </svg>
                  </div>
                )}
                {guest && !booked ? (
                  <input
                    type="text"
                    autoComplete={s.id === "you" ? "name" : "off"}
                    aria-label={`Full name: ${s.role}`}
                    placeholder="Full name, as on the ID"
                    value={names[s.id] ?? ""}
                    onChange={(e) => onName(s, e.target.value)}
                    className={cn("mt-1.5 block h-9 w-full rounded-[3px] bg-transparent text-[17px] font-medium text-(--ink) placeholder:font-normal placeholder:text-(--paper-soft) pointer-coarse:h-11", focusRing)}
                  />
                ) : (
                  <p className={cn("mt-2.5 text-[17px] font-medium", guest && "text-(--ink)")}>{s.name ?? names[s.id] ?? s.role}</p>
                )}
                <p className="text-[14px] leading-snug text-(--paper-soft)">{s.later ? `${s.role}. Signs on another day.` : s.role}</p>
              </div>
              {s.things.length > 0 && (
                <ul aria-label={`${s.tab}: what to bring`} className="grid content-start gap-1 @min-[48rem]/desk:pt-3">
                  {s.things.map((t) => {
                    const key = keyOf(act, s, t);
                    return (
                      <li key={t.id}>
                        <Checkbox
                          checked={ready.has(key)}
                          onChange={(e) => onReady(key, e.target.checked)}
                          label={t.text}
                          description={t.hint ?? (t.ifAny ? "Only if there is one." : undefined)}
                          className="w-full py-1.5 text-[15px]! [&_.text-muted-foreground]:text-[13.5px]"
                        />
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      <div className="mt-3 grid items-end gap-6 border-t border-(--rule) pt-6 @min-[34rem]/desk:grid-cols-[minmax(0,1fr)_auto]">
        <div className="min-w-0">
          <p className="text-[17px] leading-[1.9]">
            Dated at {office.dated},{" "}
            {slot ? (
              <span className="font-medium text-(--ink)">
                {datedText(slot.day)}, at {slot.from}
              </span>
            ) : (
              <span className="text-(--paper-soft)">
                this <Blank w="2.5rem" /> day of <Blank w="6rem" />, <Blank w="3.5rem" />
              </span>
            )}
          </p>
          <button type="button" onClick={onDate} className={cn("mt-1 min-h-9 cursor-pointer rounded-[3px] text-[16px] font-semibold text-(--ink) underline decoration-2 underline-offset-4 hover:decoration-4 pointer-coarse:min-h-11", focusRing)}>
            {booked ? "See your visit" : slot ? "Change the day" : "Fill in the day"}
          </button>
          <p role="status" className="mt-5 max-w-[34ch] text-[15px] leading-relaxed text-(--paper-soft)">
            {needs.length === 0 ? "" : have === needs.length ? "Everything is ready, and the seal stands up all the way round. Bring it all unsigned." : have === 0 ? `${needs.length} things to get ready. Tick one, and a piece of the seal comes up.` : `${have} of ${needs.length} ready.`}
          </p>
        </div>
        <Seal ready={needs.map((n) => ready.has(n.key))} top={office.seal.top} bottom={office.seal.bottom} className="mx-auto w-52 @min-[48rem]/desk:w-60" />
      </div>
    </article>
  );
}

const Blank = ({ w }: { w: string }) => <span aria-hidden="true" className="inline-block border-b-[1.5px] border-(--paper-ink) align-baseline" style={{ width: w }} />;
