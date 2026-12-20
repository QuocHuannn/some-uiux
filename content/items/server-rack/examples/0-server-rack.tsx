"use client";

import { useEffect, useRef, useState } from "react";
import { ServerRack, type ServerRackStatus, type ServerRackUnit } from "@/components/ui/some-uiux/server-rack/server-rack";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Server Rack";
export const flush = true;

/**
 * A made-up transcoding cage. The rack itself simulates nothing: this example plays the part of your monitoring
 * feed, appending one sample per metric every second while the rack is on screen.
 */
interface Series {
  label: string;
  unit: string;
  max: number;
  mid: number;
  swing: number;
  decimals?: number;
}
interface Host {
  id: string;
  name: string;
  role: string;
  kind?: ServerRackUnit["kind"];
  size?: 1 | 2;
  detail: string;
  series: Series[];
}

const GPU = (mid: number): Series => ({ label: "GPU", unit: "%", max: 100, mid, swing: 9 });
const TEMP = (mid: number): Series => ({ label: "Temp", unit: "°C", max: 100, mid, swing: 2 });
const OUT = (mid: number): Series => ({ label: "Out", unit: " Gb/s", max: 10, mid, swing: 0.6, decimals: 1 });

const HOSTS: Host[] = [
  { id: "ingest", name: "ingest", role: "Upload intake", size: 2, detail: "Up 23 days, 212 files queued", series: [{ label: "CPU", unit: "%", max: 100, mid: 38, swing: 12 }, { label: "Queue", unit: "", max: 400, mid: 212, swing: 30 }, { label: "In", unit: " Gb/s", max: 10, mid: 3.4, swing: 0.9, decimals: 1 }] },
  { id: "enc-1", name: "enc-1", role: "GPU encoder", detail: "Up 9 days, driver 571", series: [GPU(71), TEMP(66), OUT(2.1)] },
  { id: "enc-2", name: "enc-2", role: "GPU encoder", detail: "Up 9 days, driver 571", series: [GPU(48), TEMP(91), OUT(1.1)] },
  { id: "enc-3", name: "enc-3", role: "GPU encoder", detail: "Up 2 days, driver 571", series: [GPU(63), TEMP(64), OUT(1.9)] },
  { id: "core", name: "core-sw", role: "Aggregation switch", kind: "switch", detail: "44 of 48 ports linked", series: [{ label: "Through", unit: " Gb/s", max: 40, mid: 14, swing: 2.5, decimals: 1 }, { label: "Errors", unit: "/min", max: 20, mid: 1, swing: 1 }] },
  { id: "vault", name: "vault", role: "Media archive", kind: "storage", size: 2, detail: "Scrub finished 3 h ago", series: [{ label: "Used", unit: "%", max: 100, mid: 77, swing: 0.2 }, { label: "Read", unit: " MB/s", max: 900, mid: 430, swing: 80 }, { label: "Write", unit: " MB/s", max: 900, mid: 260, swing: 70 }] },
];
const WINDOW = 30;
const TICK = 1000;

/** A small seeded generator, so the sample feed is the same on every visit. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const nextSample = (s: Series, prev: number, mid: number, r: number) => {
  const next = prev + (mid - prev) * 0.25 + (r - 0.5) * s.swing;
  const k = 10 ** (s.decimals ?? 0);
  return Math.round(Math.min(s.max, Math.max(0, next)) * k) / k;
};

interface HostState {
  status: ServerRackStatus;
  issue?: string;
  /** Per-series centre the feed drifts toward; a fault or a restart moves it. */
  mids: number[];
  values: number[][];
}

function initial(): Record<string, HostState> {
  const r = rng(11);
  const out: Record<string, HostState> = {};
  for (const h of HOSTS) {
    const mids = h.series.map((s) => s.mid);
    const values = h.series.map((s, i) => {
      const row: number[] = [];
      let v = mids[i]!;
      for (let t = 0; t < WINDOW; t++) row.push((v = nextSample(s, v, mids[i]!, r())));
      return row;
    });
    out[h.id] = { status: "online", mids, values };
  }
  out["enc-2"] = { ...out["enc-2"]!, status: "warning", issue: "GPU at 91 °C, clocks halved to cool down" };
  return out;
}

const STALL = "Fan 3 stalled, temperature climbing";

export default function ServerRackExample() {
  const [hosts, setHosts] = useState(initial);
  const [feed, setFeed] = useState<"live" | "paused">("live");
  const [outcome, setOutcome] = useState<"works" | "fails">("works");
  const [onScreen, setOnScreen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const rand = useRef(rng(29));
  const pending = useRef(new Set<number>());
  useEffect(() => {
    const set = pending.current;
    return () => set.forEach((t) => window.clearTimeout(t));
  }, []);

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setOnScreen(!!e?.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The sample feed: one value per metric per second, only on screen, in a visible tab and while live.
  useEffect(() => {
    if (feed !== "live" || !onScreen) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "hidden") return;
      const r = rand.current;
      setHosts((all) => {
        const next: Record<string, HostState> = {};
        for (const h of HOSTS) {
          const st = all[h.id]!;
          next[h.id] = { ...st, values: h.series.map((s, i) => [...st.values[i]!.slice(1), nextSample(s, st.values[i]!.at(-1)!, st.mids[i]!, r())]) };
        }
        return next;
      });
    }, TICK);
    return () => window.clearInterval(id);
  }, [feed, onScreen]);

  const stalled = hosts["enc-3"]!.status !== "online";
  const toggleStall = () =>
    setHosts((all) => {
      const h = all["enc-3"]!;
      return { ...all, "enc-3": stalled ? { ...h, status: "online", issue: undefined, mids: [63, 64, 1.9] } : { ...h, status: "warning", issue: STALL, mids: [40, 89, 1.2] } };
    });

  const units: ServerRackUnit[] = HOSTS.map((h) => {
    const st = hosts[h.id]!;
    return {
      id: h.id,
      name: h.name,
      role: h.role,
      kind: h.kind,
      size: h.size,
      status: st.status,
      issue: st.issue,
      detail: h.detail,
      metrics: h.series.map((s, i) => ({ label: s.label, unit: s.unit, max: s.max, values: st.values[i]!, format: s.decimals ? (v: number) => v.toFixed(s.decimals) : undefined })),
    };
  });

  // Stands in for your restart API: resolves after a couple of seconds, then the host reports healthy readings.
  const restart = (unit: ServerRackUnit) => {
    const { promise, resolve, reject } = Promise.withResolvers<void>();
    const t = window.setTimeout(() => {
      pending.current.delete(t);
      if (outcome === "fails") return reject(new Error("BMC did not answer"));
      const h = HOSTS.find((x) => x.id === unit.id)!;
      setHosts((all) => ({ ...all, [unit.id]: { ...all[unit.id]!, status: "online", issue: undefined, mids: h.series.map((s) => (s.label === "Temp" ? Math.min(s.mid, 66) : s.mid)) } }));
      resolve();
    }, 2200);
    pending.current.add(t);
    return promise;
  };

  return (
    <>
      <div ref={wrap} className="mx-auto w-full max-w-[640px] px-3 py-6 sm:px-6 sm:py-10">
        <ServerRack title="Cage 2 · Transcode" subtitle="Da Nang colo, row F" units={units} defaultOpenId="enc-2" onRestart={restart} paused={feed === "paused"} />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Feed">
            <SegmentedControl
              aria-label="Feed"
              size="sm"
              value={feed}
              onValueChange={(v) => setFeed(v as "live" | "paused")}
              options={[
                { value: "live", label: "Live" },
                { value: "paused", label: "Paused" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Restart call">
            <SegmentedControl
              aria-label="Restart call"
              size="sm"
              value={outcome}
              onValueChange={(v) => setOutcome(v as "works" | "fails")}
              options={[
                { value: "works", label: "Works" },
                { value: "fails", label: "Fails" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Incident">
            <Button size="sm" variant="secondary" onClick={toggleStall}>
              {stalled ? "Clear the enc-3 fault" : "Stall a fan on enc-3"}
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
