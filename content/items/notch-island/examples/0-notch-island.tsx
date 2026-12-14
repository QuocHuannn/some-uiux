"use client";

/* eslint-disable react-hooks/set-state-in-effect, react-hooks/exhaustive-deps -- scene timeline: resets on scene/shape/run change */
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { AgentLoaderMark, type AgentPhase } from "@/components/ui/some-uiux/agent-loader/agent-loader";
import { ActivityTicks } from "@/components/ui/some-uiux/live-activity/live-activity";
import { NotchCheck, NotchElapsed, NotchIsland, type NotchShape, type NotchState } from "@/components/ui/some-uiux/notch-island/notch-island";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Notch Island";

type SceneId = "running" | "approval" | "done" | "drop" | "voice" | "budget";
const SCENES: { value: SceneId; label: string }[] = [
  { value: "running", label: "Running" },
  { value: "approval", label: "Approval" },
  { value: "done", label: "Done" },
  { value: "drop", label: "Drop" },
  { value: "voice", label: "Voice" },
  { value: "budget", label: "Budget" },
];

const ORDERS: [string, string, string, "Refund" | "Shipped" | "Delivered"][] = [
  ["#4821", "Wool scarf, grey", "EUR 39.00", "Refund"],
  ["#4817", "Desk lamp", "EUR 64.50", "Shipped"],
  ["#4815", "Ceramic mug, set of 2", "EUR 24.00", "Refund"],
  ["#4809", "Notebook set", "EUR 18.00", "Delivered"],
  ["#4806", "Wool socks", "EUR 12.50", "Delivered"],
  ["#4802", "Linen shirt", "EUR 52.00", "Delivered"],
  ["#4798", "Travel kettle", "EUR 41.00", "Shipped"],
  ["#4791", "Desk organiser", "EUR 29.90", "Delivered"],
  ["#4786", "Reading light", "EUR 33.00", "Delivered"],
  ["#4780", "Canvas tote", "EUR 16.00", "Delivered"],
];

/** The page behind the notch. */
function Orders() {
  return (
    <div className="absolute inset-x-[8%] top-16 bottom-6 flex flex-col overflow-hidden rounded-xl border border-border bg-card text-card-foreground shadow-[0_12px_32px_-16px_rgb(0_0_0/.35)]">
      <div className="flex flex-none items-center gap-2 border-b border-border px-4 py-2.5">
        <span className="flex gap-1.5">
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
          <span className="size-2.5 rounded-full bg-foreground/15" />
        </span>
        <span className="ml-2 text-[13px] font-medium">Orders</span>
        <span className="ml-auto text-[12px] text-muted-foreground">2 refunds waiting</span>
      </div>
      <div className="min-h-0 flex-1 divide-y divide-border overflow-hidden">
        {ORDERS.map(([id, name, price, status]) => (
          <div key={id} className="flex items-center gap-3 px-4 py-2.5 text-[12.5px]">
            <span className="w-12 flex-none tabular-nums text-muted-foreground">{id}</span>
            <span className="min-w-0 flex-1 truncate">{name}</span>
            <span className="tabular-nums text-muted-foreground">{price}</span>
            <span className={status === "Refund" ? "rounded-full bg-amber-500/12 px-2 py-0.5 text-[11px] font-medium text-amber-700 dark:text-amber-300" : "rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground"}>{status}</span>
          </div>
        ))}
      </div>
      <div className="flex flex-none items-center justify-between border-t border-border bg-muted/40 px-4 py-2 text-[12px] text-muted-foreground">
        <span>10 of 128 orders</span>
        <span className="tabular-nums">Refunded this week EUR 412.00</span>
      </div>
    </div>
  );
}

const icon = (path: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {path}
  </svg>
);
const MIC = icon(<path d="M8 2.5a2 2 0 0 0-2 2v3a2 2 0 0 0 4 0v-3a2 2 0 0 0-2-2zM3.5 7.5a4.5 4.5 0 0 0 9 0M8 12v2" />);
const TRAY = icon(<path d="M2.5 9.5h3l1 1.5h3l1-1.5h3M2.5 9.5l1.5-5h8l1.5 5v3h-11z" />);
const RING = (
  <svg viewBox="0 0 16 16" fill="none" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
    <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeOpacity=".25" />
    <circle cx="8" cy="8" r="5.5" stroke="currentColor" pathLength={1} strokeDasharray="1" strokeDashoffset=".22" transform="rotate(-90 8 8)" />
  </svg>
);

const PEEK_W = "w-[262px]";
const TRACK = "rgb(255 255 255 / .22)";

function Step({ n, text }: { n: number; text: string }) {
  return (
    <div className="mx-[19px] w-[223px]">
      <div className="flex justify-between text-[13px] text-white/60">
        <span>Step {n} of 3</span>
        <span>{text}</span>
      </div>
      <ActivityTicks value={n / 3} color="#2dd4bf" track={TRACK} className="mt-2" label="Run progress" />
    </div>
  );
}

interface View {
  state: NotchState;
  phase: AgentPhase;
  left: string;
  leftIcon?: ReactNode;
  right?: ReactNode;
  peek?: ReactNode;
  panel?: ReactNode;
  message: string;
}

function useView(scene: SceneId, shape: NotchShape, run: number): [NotchState, (s: NotchState) => void, View] {
  // The scene's clock, read after mount and on every change of scene, so the server render matches. A scene starts
  // once it is set, so no clock shows before then.
  const [t0, setT0] = useState<number | null>(null);
  useEffect(() => setT0(Date.now()), [scene, shape, run]);
  const [v, setV] = useState<View>({ state: "compact", phase: "write", left: "Drafting refund", message: "" });
  const [ago, setAgo] = useState(9);
  const [dropped, setDropped] = useState(false);
  const [raised, setRaised] = useState(false);
  const [left, setLeft] = useState(19);
  const [words, setWords] = useState(0);
  const set = useCallback((patch: Partial<View>) => setV((p) => ({ ...p, ...patch })), []);
  const startedAt = useMemo(() => new Date((t0 ?? 0) - 42_000), [t0]);
  const elapsed = (running = true, endedAt?: Date) => <NotchElapsed startedAt={startedAt} running={running} endedAt={endedAt} />;

  useEffect(() => {
    if (t0 === null) return;
    setAgo(9);
    setDropped(false);
    setRaised(false);
    setLeft(19);
    setWords(0);
    const at: [number, () => void][] = [];
    const later = (ms: number, fn: () => void) => at.push([ms, fn]);
    const R = "Refund agent";
    if (scene === "running") {
      set({ state: "compact", phase: "read", left: "Reading orders", right: elapsed(), peek: undefined, panel: undefined, message: `${R}: Reading orders` });
      later(1700, () => set({ state: "peek", phase: "tool", left: "Checking policy", peek: <Step n={2} text="Checking policy" />, message: `${R}: Checking policy` }));
      later(3200, () => set({ state: "compact" }));
      later(4200, () => set({ state: "peek", phase: "write", left: "Drafting refund", peek: <Step n={3} text="Drafting refund" />, message: `${R}: Drafting refund` }));
      later(5600, () => set({ state: "compact" }));
    } else if (scene === "approval") {
      set({ state: "compact", phase: "write", left: "Drafting refund", right: elapsed(), peek: undefined, panel: undefined, message: `${R}: Drafting refund` });
      later(800, () => set({ state: "expanded", phase: "wait", left: "Needs you", message: `${R} needs approval to refund order 4821` }));
    } else if (scene === "done") {
      set({ state: "compact", phase: "write", left: "Drafting refund", right: elapsed(), peek: undefined, panel: undefined, message: `${R}: Drafting refund` });
      later(2000, () => finish());
    } else if (scene === "drop") {
      set({ state: "compact", phase: "wait", left: "Research", leftIcon: TRAY, right: <span>Ready</span>, peek: undefined, panel: undefined, message: "Research ready" });
      later(800, () => set({ state: "expanded", message: "Drop a file to hand it to Research" }));
      later(2000, () => {
        setDropped(true);
        set({ phase: "read", left: "Research is reading", leftIcon: undefined, right: <NotchElapsed startedAt={new Date(Date.now() - 44_000)} />, message: "Research is reading q3-refunds.csv" });
      });
      later(3500, () => set({ state: "compact" }));
    } else if (scene === "voice") {
      set({ state: "compact", phase: "think", left: "Listening", leftIcon: MIC, right: undefined, peek: undefined, panel: undefined, message: "Voice agent listening" });
      later(700, () => set({ state: "peek" }));
      "Move the standup to ten and tell the team".split(" ").forEach((_, i) => later(700 + i * 160, () => setWords(i + 1)));
      later(2700, () => {
        setWords(99);
        set({ phase: "write", left: "Speaking", message: "Moved standup to 10:00. Told 6 people." });
      });
      later(4700, () => set({ state: "compact" }));
    } else {
      set({ state: "compact", phase: "tool", left: "Research", leftIcon: RING, right: <span>19.0k left</span>, peek: undefined, panel: undefined, message: "Research running" });
      [17, 15, 13, 11].forEach((k, i) => later(250 * (i + 1), () => setLeft(k)));
      later(1400, () => set({ state: "expanded", phase: "wait", message: "Research has 22 percent of its token budget left" }));
    }
    const timers = at.map(([ms, fn]) => setTimeout(fn, ms));
    return () => timers.forEach(clearTimeout);
  }, [scene, shape, t0]);

  function finish(denied = false) {
    const end = new Date(Date.now() - 42_000 + 134_000);
    if (denied) return set({ state: "compact", phase: "error", left: "Refund denied", right: <NotchElapsed startedAt={startedAt} running={false} endedAt={end} />, peek: undefined, panel: undefined, message: "Refund agent: refund denied" });
    set({ state: "peek", phase: "done", left: "Refund sent", right: <NotchElapsed startedAt={startedAt} running={false} endedAt={end} />, peek: <div className={`${PEEK_W} flex items-center gap-2 text-[13px] text-white/70`}><NotchCheck done className="text-emerald-400" />EUR 39.00 back to the card ending 4417</div>, panel: undefined, message: "Refund agent finished: refund sent" });
    setTimeout(() => setV((p) => (p.phase === "done" ? { ...p, state: "compact" } : p)), 1000);
  }

  useEffect(() => {
    if (scene !== "approval") return;
    const t = setInterval(() => setAgo((a) => a + 1), 1000);
    return () => clearInterval(t);
  }, [scene, t0]);

  // Derived content that follows the clocks.
  const panel: ReactNode = (() => {
    if (scene === "approval" && v.phase === "wait")
      return (
        <div className="grid gap-5 px-5 pt-4 pb-5">
          <div className="flex justify-between text-[12.5px] text-white/60">
            <span>Refund agent wants to</span>
            <span>{ago}s ago</span>
          </div>
          <div>
            <p className="text-[15px] font-medium">Refund order #4821, EUR 39.00</p>
            <p className="mt-2 text-[13px] leading-relaxed text-white/60">Return received 21 Nov. Policy allows a full refund within 30 days.</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="secondary" className="rounded-full!" onClick={() => finish(true)}>
              Deny
            </Button>
            <Button size="sm" className="rounded-full!" onClick={() => finish()}>
              Approve
            </Button>
          </div>
        </div>
      );
    if (scene === "drop")
      return (
        <div className="px-4 pb-4">
          {dropped ? (
            <div className="flex items-center gap-3 rounded-xl bg-white/8 px-3 py-3 text-[13px]">
              <span className="grid size-8 place-items-center rounded-lg bg-white/10 [&_svg]:size-4">{icon(<path d="M4 2.5h5l3 3v8H4zM9 2.5v3h3" />)}</span>
              <span>
                <span className="block font-medium">q3-refunds.csv</span>
                <span className="block text-[12px] text-white/60">48 KB · handed to Research</span>
              </span>
            </div>
          ) : (
            <div onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); setDropped(true); set({ phase: "read", left: "Research is reading", leftIcon: undefined, right: <NotchElapsed startedAt={new Date(Date.now() - 44_000)} />, message: "Research is reading q3-refunds.csv" }); }} className="grid h-20 place-items-center rounded-xl border border-dashed border-white/25 text-[13px] text-white/60">
              Drop to hand it to Research
            </div>
          )}
        </div>
      );
    if (scene === "budget" && v.phase === "wait")
      return (
        <div className="grid gap-3 px-4 pb-4">
          <p className="text-[13px] leading-snug text-white/70">Research has used 78% of today&apos;s 50k tokens with 3 sources still to read.</p>
          <div className="flex gap-2">
            <Button size="sm" variant="secondary" className="rounded-full!" onClick={() => set({ state: "compact", phase: "wait", left: "Paused", message: "Research paused" })}>
              Pause
            </Button>
            <Button size="sm" className="rounded-full!" onClick={() => { setRaised(true); setLeft(36); set({ state: "compact", phase: "tool", message: "Research budget raised to 75k" }); }}>
              Raise to 75k
            </Button>
          </div>
        </div>
      );
    return undefined;
  })();

  const peek: ReactNode = scene === "voice" ? <div className={`${PEEK_W} text-[13px] text-white/70`}>{words >= 99 ? "Moved standup to 10:00. Told 6 people." : "Move the standup to ten and tell the team".split(" ").slice(0, words).join(" ")}</div> : v.peek;
  const right = scene === "budget" ? <span>{raised ? `${left}.0k left` : `${left}.0k left`}</span> : v.right;
  return [v.state, (s) => setV((p) => ({ ...p, state: s })), { ...v, panel, peek, right }];
}

export default function NotchIslandExample() {
  const [shape, setShape] = useState<NotchShape>("notch");
  const [scene, setScene] = useState<SceneId>("running");
  const [run, setRun] = useState(0);
  const [state, setState, v] = useView(scene, shape, run);
  const leftNode = (
    <>
      {scene === "drop" || scene === "voice" || scene === "budget" ? <span className="grid size-4 place-items-center [&_svg]:size-4">{(v as View).leftIcon ?? <AgentLoaderMark phase={v.phase} />}</span> : <AgentLoaderMark phase={v.phase} />}
      <span>{v.left}</span>
    </>
  );
  return (
    <>
      <div className="flex justify-center py-6">
        <div className="relative aspect-[16/10] w-full max-w-[720px] overflow-hidden rounded-t-xl rounded-b-md bg-muted ring-1 ring-border" style={{ ["--su-accent" as string]: "#2dd4bf" }}>
          <Orders />
          <NotchIsland shape={shape} label={scene === "voice" ? "Voice agent" : scene === "drop" || scene === "budget" ? "Research" : "Refund agent"} state={state} onStateChange={setState} left={leftNode} right={v.right} peek={v.peek} message={v.message}>
            {v.panel}
          </NotchIsland>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl aria-label="Shape" size="sm" value={shape} onValueChange={(s) => setShape(s as NotchShape)} options={[{ value: "notch", label: "Notch" }, { value: "island", label: "Island" }]} />
          </PanelRow>
          <PanelRow label="Scene">
            <SegmentedControl aria-label="Scene" size="sm" value={scene} onValueChange={(s) => setScene(s as SceneId)} options={SCENES} />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
