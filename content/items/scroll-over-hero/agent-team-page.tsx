/** An invented app page (1280 x 800): a sidebar and an "Agent team" view, drawn for the Scroll-over Hero demo. */
import type { ReactNode } from "react";

const icon = (d: ReactNode) => (
  <svg viewBox="0 0 24 24" className="size-4 flex-none" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const NAV: [string, ReactNode, string?][] = [
  ["Overview", icon(<path d="M4 11l8-7 8 7v9h-5v-6H9v6H4z" />)],
  ["Runs", icon(<path d="M4 7h16M4 12h10M4 17h13" />), "26"],
  ["Schedule", icon(<><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>)],
  ["Agent team", icon(<><circle cx="12" cy="8" r="3.5" /><path d="M5 20c1-4 4-6 7-6s6 2 7 6" /></>)],
  ["Live", icon(<path d="M3 12h4l3-6 4 12 3-6h4" />), "3"],
];
const QUEUES: [string, ReactNode, string][] = [
  ["Billing", icon(<><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /></>), "18"],
  ["Refunds", icon(<path d="M9 7L4 12l5 5M4 12h11a5 5 0 010 10" />), "7"],
];
const AGENTS: [string, string, string][] = [
  ["Researcher", "Atlas 5", "ok"],
  ["Coder", "Atlas Max 5", "ok"],
  ["Reviewer", "Needs you", "warn"],
  ["Writer", "Atlas Mini 5", ""],
];
// agent centres across the canvas, in % of its width
const X = [15.9, 38.6, 61.4, 84.1];

// a neutral peak mark for the invented Atlas model, no vendor logo
const PEAK = "M4 19 12 5l8 14M8 13h8";

const Node = ({ name, sub, state, lead }: { name: string; sub: string; state: string; lead?: boolean }) => (
  <div className={`flex w-28 flex-col items-center ${lead ? "gap-[9px]" : "gap-3"}`}>
    <span
      className={`relative grid place-items-center rounded-xl bg-card shadow-sm dark:bg-[#0d0d0d] ${lead ? "size-16 border border-[#c6c7f2] ring-4 ring-[#e3e3f4] dark:border-[#2e305b] dark:ring-[#151526]" : "size-14"} ${state === "warn" ? "border-2 border-[#feab2b] bg-[#fef6e9] dark:border-[#d58203] dark:bg-[#271f12]" : lead ? "" : "border border-border"}`}
    >
      <svg viewBox="0 0 24 24" className={lead ? "size-8 text-[#5b5bd6] dark:text-[#9b9cf0]" : "size-7 text-[#5b5bd6] dark:text-[#9b9cf0]"} fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" aria-hidden="true">
        <path d={PEAK} />
      </svg>
      {state && (
        <span className={`absolute -right-1 -top-1 grid size-3.5 place-items-center rounded-full border-2 border-card text-white ${state === "ok" ? "bg-emerald-500" : "bg-amber-600"}`}>
          <svg viewBox="0 0 12 12" className="size-2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            {state === "ok" ? <path d="M3 6.2l2 2 4-4.4" /> : <path d="M6 3.5V6.5M6 8.5v.01" />}
          </svg>
        </span>
      )}
    </span>
    <span className="flex flex-col items-center rounded bg-background px-1">
      <span className="text-[13px] leading-4 font-semibold">{name}</span>
      <span className={`text-[11px] leading-[14px] ${state === "warn" ? "font-semibold text-[#c56624] dark:text-[#dea101]" : "text-muted-foreground"}`}>{sub}</span>
    </span>
  </div>
);

const Row = ({ label, ic, count, active }: { label: string; ic: ReactNode; count?: string; active?: boolean }) => (
  <span className={`flex items-center gap-2.5 rounded-lg px-3 py-[5.5px] text-[14px] ${active ? "bg-muted font-semibold text-foreground" : "text-muted-foreground"}`}>
    {ic}
    <span className="flex-1">{label}</span>
    {count && <span className="rounded-md bg-muted px-1.5 text-[11px] tabular-nums">{count}</span>}
  </span>
);

export function AgentTeamPage() {
  return (
    <div className="flex h-full w-full bg-background text-foreground">
      <aside className="flex w-[230px] flex-none flex-col gap-px border-r border-border p-1.5">
        <div className="mb-[18px] flex items-center gap-2.5 px-3.5 pt-[7px] pb-1">
          <span className="grid size-[22px] place-items-center rounded-md bg-indigo-500 text-white">
            <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M6 12.5l4 4 8-9" />
            </svg>
          </span>
          <span className="flex flex-1 flex-col leading-tight">
            <span className="text-[13px] font-semibold">Relaybox</span>
            <span className="text-[11px] text-muted-foreground">Support agents</span>
          </span>
          <svg viewBox="0 0 24 24" className="size-3.5 text-muted-foreground" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M8 9l4-4 4 4M8 15l4 4 4-4" />
          </svg>
        </div>
        {NAV.map(([n, ic, c]) => (
          <Row key={n} label={n} ic={ic} count={c} active={n === "Agent team"} />
        ))}
        <span className="mt-4 mb-1 px-2.5 text-[11px] text-muted-foreground">Queues</span>
        {QUEUES.map(([n, ic, c]) => (
          <Row key={n} label={n} ic={ic} count={c} />
        ))}
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <div className="flex h-[56px] flex-none items-center justify-between border-b border-border px-[19px]">
          <span className="text-[12px] text-muted-foreground">
            Relaybox &nbsp;›&nbsp; <b className="font-semibold text-foreground">Agent team</b>
          </span>
          <span className="grid size-7 place-items-center rounded-full border border-border bg-indigo-50 text-[10px] font-semibold text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300">MT</span>
        </div>
        <div className="flex flex-col gap-[11px] px-[19px] pt-[17px] pb-6">
          <div>
            <h2 className="text-[22px] font-semibold">Agent team</h2>
            <p className="text-[13px] text-muted-foreground">Refund #4821 · one orchestrator, four agents</p>
          </div>
          <div className="relative h-[320px] rounded-xl border border-border bg-[radial-gradient(circle,rgb(0_0_0/.14)_1px,transparent_1.2px)] bg-[length:16px_16px] dark:bg-[radial-gradient(circle,rgb(255_255_255/.14)_1px,transparent_1.2px)]">
            <svg aria-hidden="true" className="absolute inset-0 size-full text-border" preserveAspectRatio="none" viewBox="0 0 1010 320">
              <g fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke">
                <path d="M505 69V162" vectorEffect="non-scaling-stroke" />
                <path d={`M${X[0] * 10.1} 208V170Q${X[0] * 10.1} 162 ${X[0] * 10.1 + 8} 162H${X[3] * 10.1 - 8}Q${X[3] * 10.1} 162 ${X[3] * 10.1} 170V208`} vectorEffect="non-scaling-stroke" />
                {X.slice(1, 3).map((x) => (
                  <path key={x} d={`M${x * 10.1} 162V208`} vectorEffect="non-scaling-stroke" />
                ))}
              </g>
            </svg>
            <div className="absolute top-[5px] left-1/2 -translate-x-1/2">
              <Node name="Orchestrator" sub="Atlas Max 5" state="" lead />
            </div>
            {AGENTS.map(([n, s, st], i) => (
              <div key={n} className="absolute top-[208px] -translate-x-1/2" style={{ left: `${X[i]}%` }}>
                <Node name={n} sub={s} state={st} />
              </div>
            ))}
          </div>
          <div className="grid grid-cols-3 divide-x divide-border rounded-xl border border-border py-5 text-center">
            {[["$1.91", "Cost so far"], ["2/4", "Steps done"], ["1", "Needs you"]].map(([v, l]) => (
              <div key={l}>
                <div className={`text-[26px] font-semibold ${l === "Needs you" ? "text-amber-600" : ""}`}>{v}</div>
                <div className="text-[12px] text-muted-foreground">{l}</div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}
