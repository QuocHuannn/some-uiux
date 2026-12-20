"use client";

/**
 * The lower half of the Timetable landing page.
 *
 * Platforms: one numbered sign per SDK (a tablist with arrow keys, Home and End) over that platform's install line and
 * the same run written for it.
 * Fares: runs a day and stops per run price a month on a fare chart, a table with one column per fare; the cheaper
 * column is marked and the totals are read out once a slider is let go.
 * Sandbox: three steps from key to first run, and a test key form that checks the address, shows a key made from it,
 * and hands the focus to the answer.
 */
import { useId, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { AnimatedNumber } from "@/components/ui/some-uiux/animated-number";
import { Button } from "@/components/ui/some-uiux/button";
import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { Slider } from "@/components/ui/some-uiux/slider";
import { cn } from "@/lib/some-uiux/utils";
import { FARE_IDS, FARES, PLATFORMS, fareQuote, testKeyFor, type FareId, type PlatformId } from "./timetable-landing-data";

const MONO = "font-mono text-[11px] tracking-[0.16em] uppercase";
const USD = { style: "currency", currency: "USD" } as const;
const usd = new Intl.NumberFormat("en-US", USD);
const count = new Intl.NumberFormat("en-US");

/* ── Platforms ── */

export function Platforms({ defaultPlatform }: { defaultPlatform: PlatformId }) {
  const ids = useId();
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const [platform, setPlatform] = useState<PlatformId>(defaultPlatform);
  const index = Math.max(0, PLATFORMS.findIndex((p) => p.id === platform));
  const current = PLATFORMS[index];

  const onKeyDown = (e: KeyboardEvent) => {
    const last = PLATFORMS.length - 1;
    const next = { ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1, ArrowUp: index - 1, Home: 0, End: last }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const i = (next + PLATFORMS.length) % PLATFORMS.length;
    setPlatform(PLATFORMS[i].id);
    tabs.current[i]?.focus();
  };

  return (
    <div className="mt-8 grid gap-5 lg:grid-cols-[minmax(0,0.62fr)_minmax(0,1.38fr)] lg:gap-8">
      <div role="tablist" aria-label="Platform" onKeyDown={onKeyDown} className="grid grid-cols-2 gap-2 self-start lg:grid-cols-1">
        {PLATFORMS.map((p, i) => {
          const on = i === index;
          return (
            <button
              key={p.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              id={`${ids}-tab-${p.id}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`${ids}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setPlatform(p.id)}
              className={cn(
                "flex min-w-0 cursor-pointer items-center gap-3 rounded-[14px] border p-2.5 text-left outline-none transition-[background-color,border-color] duration-(--su-dur-fast) focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
                on ? "border-[var(--su-tt-line)] bg-[color-mix(in_srgb,var(--su-tt-line)_9%,var(--card))]" : "border-[var(--border)] bg-card hover:border-foreground/25",
              )}
            >
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-[9px] bg-[var(--su-tt-board)] font-mono text-[17px] font-semibold text-[var(--su-tt-board-line)]">
                {p.number}
              </span>
              <span className="min-w-0">
                <span className="sr-only">Platform {p.number}: </span>
                <span className="block truncate text-[14px] font-medium">{p.label}</span>
                <span className="block truncate font-mono text-[11px] text-muted-foreground" aria-hidden="true">
                  Platform {p.number}
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div id={`${ids}-panel`} role="tabpanel" aria-labelledby={`${ids}-tab-${current.id}`} className="grid min-w-0 gap-3">
        <CodeBlock code={current.install} language="bash" label="Install" wrapToggle={false} className="bg-card" />
        <CodeBlock code={current.code} language={current.language} filename={current.filename} lineNumbers className="bg-card" />
      </div>
    </div>
  );
}

/* ── Fares ── */

const FARE_ROWS: { label: string; value: (id: FareId) => string }[] = [
  { label: "Each month", value: (id) => (FARES[id].monthly ? usd.format(FARES[id].monthly) : "Nothing") },
  { label: "Stops included", value: (id) => count.format(FARES[id].included) },
  { label: "Each 1,000 after", value: (id) => usd.format(FARES[id].perThousand) },
  { label: "Waiting at a signal", value: () => "Free" },
];

export function Fares() {
  const [runs, setRuns] = useState(400);
  const [stops, setStops] = useState(12);
  const [said, setSaid] = useState("");
  const quote = fareQuote(runs, stops);

  const announce = (r: number, s: number) => {
    const q = fareQuote(r, s);
    setSaid(`${count.format(q.stops)} stops a month: ${FARES.perStop.name} ${usd.format(q.perStop)}, ${FARES.season.name} ${usd.format(q.season)}. Cheaper: ${FARES[q.cheaper].name}.`);
  };

  // The cheaper fare's column is tinted from its header to its total.
  const col = (id: FareId, edge?: "top" | "bottom") =>
    cn(
      "px-2.5 transition-colors duration-(--su-dur-base) sm:px-4",
      id === quote.cheaper && "bg-[color-mix(in_srgb,var(--su-tt-line)_11%,var(--card))]",
      edge === "top" && "rounded-t-[14px]",
      edge === "bottom" && "rounded-b-[14px]",
    );

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-10">
      <div className="rounded-[20px] border border-[var(--border)] bg-card p-5 sm:p-6">
        <div className="grid gap-7">
          <Slider
            label="Runs a day"
            min={20}
            max={3000}
            step={10}
            largeStep={100}
            value={runs}
            onValueChange={setRuns}
            onValueCommit={(v) => announce(v, stops)}
            formatValue={(v) => count.format(v)}
            marks={[{ value: 20, label: "20" }, { value: 1500, label: "1,500" }, { value: 3000, label: "3,000" }]}
          />
          <Slider
            label="Stops per run"
            min={2}
            max={40}
            value={stops}
            onValueChange={setStops}
            onValueCommit={(v) => announce(runs, v)}
            marks={[{ value: 2, label: "2" }, { value: 20, label: "20" }, { value: 40, label: "40" }]}
          />
        </div>
        <p className="mt-7 border-t border-[var(--border)] pt-4 text-[14px] text-muted-foreground">
          That is{" "}
          <span className="font-medium text-foreground tabular-nums">
            <AnimatedNumber value={quote.stops} format={{ maximumFractionDigits: 0 }} locale="en-US" />
          </span>{" "}
          stops over {FARES.days} days.
        </p>
        <p className="sr-only" aria-live="polite">
          {said}
        </p>
      </div>

      <div className="min-w-0">
        <div className="rounded-[20px] border border-[var(--border)] bg-card p-2 sm:p-3">
          <table className="w-full table-fixed border-separate border-spacing-0 text-left text-[13.5px]">
            <caption className="sr-only">Fare chart</caption>
            <colgroup>
              <col className="w-[30%] sm:w-[34%]" />
              <col />
              <col />
            </colgroup>
            <thead>
              <tr>
                <td className="p-0" />
                {FARE_IDS.map((id) => (
                  <th key={id} scope="col" className={cn(col(id, "top"), "pt-3 pb-3 align-top font-normal")}>
                    <span className="block text-[15px] font-semibold">{FARES[id].name}</span>
                    <span
                      aria-hidden={id !== quote.cheaper}
                      className={cn(
                        "mt-1.5 inline-block rounded-full bg-[var(--su-tt-line)] px-2 py-0.5 text-[11.5px] font-medium text-[var(--su-tt-on-line)] transition-opacity duration-(--su-dur-fast)",
                        id === quote.cheaper ? "opacity-100" : "opacity-0",
                      )}
                    >
                      Cheaper
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FARE_ROWS.map((row) => (
                <tr key={row.label}>
                  <FareLabel>{row.label}</FareLabel>
                  {FARE_IDS.map((id) => (
                    <td key={id} className={cn(col(id), "border-t border-[var(--border)] py-2.5 tabular-nums")}>
                      {row.value(id)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <FareLabel className="align-bottom font-medium text-foreground">Your month</FareLabel>
                {FARE_IDS.map((id) => (
                  <td key={id} className={cn(col(id, "bottom"), "border-t border-[var(--border)] pt-3 pb-3.5")}>
                    <span className="block text-[17px] leading-none font-semibold tracking-[-0.02em] tabular-nums sm:text-[28px]">
                      <AnimatedNumber value={quote[id]} format={USD} locale="en-US" />
                    </span>
                    <span className="mt-1 block text-[12px] text-muted-foreground">a month</span>
                  </td>
                ))}
              </tr>
            </tfoot>
          </table>
        </div>
        <p className="mt-3 text-[12.5px] leading-relaxed text-muted-foreground">Prices in US dollars before tax; a month is {FARES.days} days here.</p>
      </div>
    </div>
  );
}

function FareLabel({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <th scope="row" className={cn("border-t border-[var(--border)] py-2.5 pr-2 pl-2.5 text-[13px] leading-snug font-normal text-muted-foreground sm:pl-3", className)}>
      {children}
    </th>
  );
}

/* ── Sandbox ── */

const FIRST_RUN = [
  { title: "Install the client", body: "Each platform above has its one-line install." },
  { title: "Put the key in ASHWAY_KEY", body: "Every client reads it from the environment; there is nothing else to set." },
  { title: "Start a run and let it hold", body: "Mark Send with a hold, then release it from the console or the command line." },
];

export function Sandbox({ onKey }: { onKey?: (email: string) => void }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [sent, setSent] = useState<{ email: string; key: string } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const value = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
      setError(value ? "That address is missing a part; check it and try again." : "Add the email the key should go to.");
      inputRef.current?.focus();
      return;
    }
    setSent({ email: value, key: testKeyFor(value) });
    onKey?.(value);
    // The form unmounts: its answer takes the focus.
    requestAnimationFrame(() => doneRef.current?.focus());
  };

  return (
    <div className="mt-8 grid gap-6 lg:grid-cols-2 lg:gap-8">
      <div className="min-w-0 rounded-[20px] border border-[var(--border)] bg-card p-5 sm:p-6">
        <p className={cn(MONO, "text-muted-foreground")}>From key to first run</p>
        <ol className="mt-5 grid gap-5">
          {FIRST_RUN.map((s, i) => (
            <li key={s.title} className="flex items-start gap-3.5">
              <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-[8px] bg-[var(--su-tt-board)] font-mono text-[13px] font-semibold text-[var(--su-tt-board-line)]">
                {i + 1}
              </span>
              <span className="min-w-0">
                <span className="block text-[14.5px] font-medium">{s.title}</span>
                <span className="mt-0.5 block text-[13.5px] leading-relaxed text-pretty text-muted-foreground">{s.body}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      {sent ? (
        <div className="min-w-0 rounded-[20px] border border-[var(--su-tt-line)] bg-card p-5 sm:p-6">
          <p className={cn(MONO, "text-[var(--su-tt-line-ink)]")}>Key issued</p>
          <h3 ref={doneRef} tabIndex={-1} className="mt-2 text-[22px] font-semibold tracking-[-0.015em] outline-none">
            Your test key is ready.
          </h3>
          <p className="mt-2 text-[14px] leading-relaxed text-pretty text-muted-foreground">
            A copy is on its way to <span className="break-all text-foreground">{sent.email}</span>. It only reaches the sandbox, and it stops working after 30 days.
          </p>
          <div className="mt-4 flex items-center gap-2 rounded-[12px] border border-[var(--border)] bg-muted/50 py-1.5 pr-1.5 pl-3">
            <code className="min-w-0 flex-1 truncate font-mono text-[13px]">{sent.key}</code>
            <CopyButton value={sent.key} label="Copy key" />
          </div>
          <Button
            variant="secondary"
            className="mt-5"
            onClick={() => {
              setSent(null);
              requestAnimationFrame(() => inputRef.current?.focus());
            }}
          >
            Use another email
          </Button>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="min-w-0 rounded-[20px] border border-[var(--border)] bg-card p-5 sm:p-6">
          <h3 className="text-[22px] font-semibold tracking-[-0.015em]">Get a test key</h3>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">Free in the sandbox: runs, holds and receipts behave as they will in production.</p>
          <FormField label="Work email" error={error} className="mt-5">
            <Input
              ref={inputRef}
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError(undefined);
              }}
            />
          </FormField>
          <Button type="submit" className="mt-5 w-full sm:w-auto">
            Send me a test key
          </Button>
        </form>
      )}
    </div>
  );
}
