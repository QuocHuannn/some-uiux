"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { useHydrated, useSiteTheme } from "@/components/site/client-hooks";
import { cn } from "@/lib/some-uiux/utils";
import type { FlowEntry } from "../_lib/data";
import { FLOW_STATE_LABEL } from "../_lib/spec";
import { FilmStripPicker } from "./film-strip";

type Device = "desktop" | "phone";

const TAB = "relative h-10 cursor-pointer px-0.5 text-[14px] font-medium transition-colors duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid";
const SEG = "grid size-8 cursor-pointer place-items-center rounded-[7px] transition-[background-color,color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring focus-visible:outline-solid pointer-coarse:size-10";

/**
 * The width the desktop view lays a step out at, scaled down to the stage: the flow as a 1280px window shows it. A
 * stage narrower than NARROW (a phone, where there is no device choice) shows the step at its own width instead.
 */
const DESKTOP_W = 1280;
const NARROW = 640;

/** The step's preview page, sized to its content (the page reports its height) and to the chosen device. */
function Stage({ item, n, device, onNarrow }: { item: string; n: number; device: Device; onNarrow: (narrow: boolean) => void }) {
  const theme = useSiteTheme();
  const hydrated = useHydrated();
  const frame = useRef<HTMLIFrameElement>(null);
  const box = useRef<HTMLDivElement>(null);
  // The preview page only reports growth (its body is at least the frame's height), so start short.
  const [height, setHeight] = useState(640);
  const [width, setWidth] = useState(0);
  const layoutW = width && width < NARROW ? width : DESKTOP_W;
  const scale = width ? Math.min(1, width / layoutW) : 1;
  const narrow = width > 0 && width < NARROW;
  useEffect(() => onNarrow(narrow), [narrow, onNarrow]);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow || e.data?.type !== "su-frame-height") return;
      setHeight(Math.max(400, Math.min(1400, Math.ceil(e.data.height))));
    };
    window.addEventListener("message", on);
    return () => window.removeEventListener("message", on);
  }, []);
  const src = `/preview/${item}/${n}?theme=${hydrated ? theme : "light"}`;
  return (
    <div className="relative overflow-hidden rounded-[18px] border bg-[color-mix(in_oklab,var(--muted)_70%,var(--background))] bg-[linear-gradient(to_right,color-mix(in_oklab,var(--foreground)_5%,transparent)_1px,transparent_1px),linear-gradient(to_bottom,color-mix(in_oklab,var(--foreground)_5%,transparent)_1px,transparent_1px)] bg-[size:24px_24px] p-3 sm:p-6">
      {device === "phone" ? (
        <div className="mx-auto w-[390px] max-w-full rounded-[44px] border-[10px] border-[#151515] bg-[#151515] shadow-[0_24px_48px_-24px_rgb(0_0_0/0.45)] dark:border-[#2a2a2a] dark:bg-[#2a2a2a]">
          <iframe key={`${src}-phone`} ref={frame} src={src} title="Phone preview of this step" className="block h-[720px] w-full rounded-[34px] border-0 bg-background" />
        </div>
      ) : (
        <div ref={box} className="overflow-hidden rounded-[12px] border bg-background shadow-[0_1px_2px_rgb(0_0_0/0.04),0_16px_40px_-24px_rgb(0_0_0/0.3)]" style={{ height: Math.round(height * scale) }}>
          <iframe
            key={src}
            ref={frame}
            src={src}
            title="Preview of this step"
            style={{ width: layoutW, height, transform: `scale(${scale})` }}
            className="block origin-top-left border-0"
          />
        </div>
      )}
    </div>
  );
}

function Viewer({ flow }: { flow: FlowEntry }) {
  const [n, setN] = useState(0);
  // ?step=<n> opens that step. Read after mount: the page is static, so its HTML is the first step's.
  useEffect(() => {
    const asked = Number(new URLSearchParams(window.location.search).get("step"));
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only readable once mounted
    if (Number.isInteger(asked) && asked > 0 && asked < flow.steps.length) setN(asked);
  }, [flow.steps.length]);
  const [tab, setTab] = useState<"live" | "spec">("live");
  const [device, setDevice] = useState<Device>("desktop");
  // A stage narrower than NARROW lays the step out at phone width, so the caption names it a phone.
  const [narrow, setNarrow] = useState(false);
  const step = flow.steps[n];
  const pick = (next: number) => {
    setN(next);
    window.history.replaceState(window.history.state, "", `?step=${next}`);
  };
  // Keyboard: the arrow keys move along the strip while focus is in it.
  const onKey = (e: KeyboardEvent) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const next = Math.min(flow.steps.length - 1, Math.max(0, n + (e.key === "ArrowRight" ? 1 : -1)));
    if (next === n) return;
    e.preventDefault();
    pick(next);
  };

  return (
    <div className="flex flex-col gap-10">
      <div onKeyDown={onKey}>
        <FilmStripPicker item={flow.item} steps={flow.steps} value={n} onChange={pick} />
      </div>
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_300px] lg:gap-12">
        <section aria-label={`${step.label}, step ${n + 1} of ${flow.steps.length}`} className="flex min-w-0 flex-col gap-4">
          <div className="flex items-end justify-between gap-3 border-b">
            <div role="tablist" aria-label="View" className="flex gap-5">
              {(["live", "spec"] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  role="tab"
                  id={`flow-tab-${t}`}
                  aria-controls={`flow-panel-${t}`}
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={cn(TAB, tab === t ? "text-foreground after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-foreground" : "text-muted-foreground hover:text-foreground")}
                >
                  {t === "live" ? "Live" : "Spec"}
                </button>
              ))}
            </div>
            {tab === "live" && (
              <div role="group" aria-label="Device" className="mb-1.5 hidden gap-0.5 rounded-[10px] border bg-card p-0.5 sm:flex">
                {(["desktop", "phone"] as const).map((d) => (
                  <button
                    key={d}
                    type="button"
                    aria-pressed={device === d}
                    aria-label={d === "desktop" ? "Desktop" : "Phone"}
                    disabled={d === "phone" && !flow.phone}
                    onClick={() => setDevice(d)}
                    className={cn(SEG, device === d ? "bg-muted text-foreground shadow-[inset_0_0_0_1px_var(--border)]" : "text-muted-foreground hover:bg-muted/60 hover:text-foreground", "disabled:cursor-not-allowed disabled:opacity-40")}
                  >
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="size-4">
                      {d === "desktop" ? (
                        <>
                          <rect x="1.5" y="2.5" width="13" height="8.5" rx="1.5" />
                          <path d="M5.5 13.5h5M8 11v2.5" />
                        </>
                      ) : (
                        <>
                          <rect x="4.5" y="1.75" width="7" height="12.5" rx="1.75" />
                          <path d="M7.25 11.75h1.5" />
                        </>
                      )}
                    </svg>
                  </button>
                ))}
              </div>
            )}
          </div>

          {tab === "live" ? (
            <div role="tabpanel" id="flow-panel-live" aria-labelledby="flow-tab-live" className="flex flex-col gap-3">
              <span className="inline-flex w-fit items-center gap-2 rounded-full border bg-card px-2.5 py-1 text-[12.5px] font-medium">
                <span aria-hidden="true" className={cn("size-1.5 rounded-full", step.state === "error" ? "bg-red-500" : step.state === "approval" ? "bg-amber-500" : step.state === "done" ? "bg-emerald-500" : step.state === "loading" ? "bg-sky-500" : "bg-foreground/40")} />
                {FLOW_STATE_LABEL[step.state]}
              </span>
              <Stage key={`${n}-${device}`} item={flow.item} n={n} device={device} onNarrow={setNarrow} />
              <p className="font-mono text-[10.5px] tracking-[0.08em] text-muted-foreground uppercase">
                Fig. {n + 1} · {step.label} · {FLOW_STATE_LABEL[step.state]} · {device === "phone" ? "Phone 390" : narrow ? "Phone" : "Desktop"}
              </p>
              <p aria-live="polite" className="max-w-[62ch] text-[14.5px] leading-6 text-pretty">
                {step.caption}
              </p>
              <a
                href={`/preview/${flow.item}/${n}`}
                target="_blank"
                rel="noopener"
                className="w-fit text-[13px] font-medium text-muted-foreground underline decoration-foreground/25 underline-offset-[3px] hover:text-foreground hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring focus-visible:outline-solid"
              >
                Open this step on its own<span className="sr-only"> (opens a new tab)</span>
              </a>
            </div>
          ) : (
            <div role="tabpanel" id="flow-panel-spec" aria-labelledby="flow-tab-spec" className="flex flex-col gap-5">
              <div className="overflow-x-auto rounded-[12px] border">
                <table className="w-full min-w-[560px] text-left text-[13px]">
                  <caption className="sr-only">Steps of the flow</caption>
                  <thead className="bg-muted/50 text-[12px] text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-3 py-2 font-medium">Step</th>
                      <th scope="col" className="px-3 py-2 font-medium">Opens</th>
                      <th scope="col" className="px-3 py-2 font-medium">Data</th>
                      <th scope="col" className="px-3 py-2 font-medium">Callbacks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {flow.steps.map((s, i) => (
                      <tr key={s.id} className={cn("border-t align-top", i === n && "bg-muted/40")}>
                        <th scope="row" className="px-3 py-2.5 font-medium">
                          {String(i + 1).padStart(2, "0")} {s.label}
                        </th>
                        <td className="px-3 py-2.5 text-muted-foreground">{FLOW_STATE_LABEL[s.state]}</td>
                        <td className="px-3 py-2.5 font-mono text-[12px]">{s.data.length ? s.data.join(", ") : "-"}</td>
                        <td className="px-3 py-2.5 font-mono text-[12px]">{s.callbacks.length ? s.callbacks.join(", ") : "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <pre className="overflow-x-auto rounded-[12px] border bg-card p-4 font-mono text-[12px] leading-5">
                {JSON.stringify(
                  {
                    flow: flow.slug,
                    screens: flow.steps.map((s) => s.id).join(", "),
                    blocks: flow.blocks.map((b) => b.name).join(", "),
                    callbacks: [...new Set(flow.steps.flatMap((s) => s.callbacks))].join(", "),
                    states: flow.states.join(", "),
                    phone: flow.phone,
                  },
                  null,
                  2,
                )}
              </pre>
            </div>
          )}
        </section>

        <aside aria-label="What this flow needs" className="flex flex-col gap-8">
          <div>
            <h2 className="font-mono text-[11px] tracking-[0.1em] text-muted-foreground uppercase">What this flow needs</h2>
            <ol className="mt-3 border-t">
              {flow.steps.map((s, i) => (
                <li key={s.id} className={cn("grid grid-cols-[2rem_minmax(0,1fr)] gap-x-2 border-b py-3 font-mono text-[12px] leading-5", i === n ? "text-foreground" : "text-muted-foreground")}>
                  <span aria-hidden="true">{String(i + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    <span className="sr-only">{s.label}: </span>
                    <span className={cn("block", i === n && "font-semibold")}>{s.data.length ? s.data.join(", ") : "-"}</span>
                    {s.callbacks.length > 0 && <span className="block">{s.callbacks.join(", ")}</span>}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>
    </div>
  );
}

/** The flow page's body: the frames, the live step (or its spec) and what each step needs. `?step=<n>` opens a step. */
export function FlowViewer({ flow }: { flow: FlowEntry }) {
  return <Viewer flow={flow} />;
}
