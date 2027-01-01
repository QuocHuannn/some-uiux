"use client";

import { useEffect, useRef, useState } from "react";
import { DotMatrixLoader, type DotMatrixPattern, type DotMatrixState } from "@/components/ui/some-uiux/dot-matrix-loader/dot-matrix-loader";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Dot Matrix Loader";
export const flush = true;

interface Device {
  id: string;
  name: string;
  model: string;
  pattern: DotMatrixPattern;
  /** ms before the device answers with a size, then ms per 10% sent. */
  answersAfter: number;
  pace: number;
}

const DEVICES: Device[] = [
  { id: "kiln", name: "Pottery kiln", model: "Controller · shed", pattern: "tide", answersAfter: 700, pace: 240 },
  { id: "gate", name: "Driveway gate", model: "Motor unit · front", pattern: "radar", answersAfter: 1500, pace: 170 },
  { id: "hive", name: "Beehive scale", model: "Sensor · orchard", pattern: "fireflies", answersAfter: 2300, pace: 310 },
];

interface Row {
  state: DotMatrixState;
  progress?: number;
  note: string;
}

/** Halfway through: one device has not answered yet, two are receiving. It stays like this until you move the switch. */
const HALFWAY: Record<string, Row> = {
  kiln: { state: "loading", progress: 0.7, note: "Sending 70%" },
  gate: { state: "loading", progress: 0.3, note: "Sending 30%" },
  hive: { state: "loading", note: "Waiting for it to answer" },
};

const DONE: Row = { state: "success", note: "On 7.4" };
const NO_ANSWER: Row = { state: "error", note: "No answer, still on 7.3" };

export default function DotMatrixLoaderExample() {
  const [rows, setRows] = useState(HALFWAY);
  const [running, setRunning] = useState(true);
  const [hiveOnline, setHiveOnline] = useState(true);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const patch = (id: string, row: Row) => setRows((r) => ({ ...r, [id]: row }));
  const later = (ms: number, fn: () => void) => void timers.current.push(window.setTimeout(fn, ms));

  const stop = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const show = (loaded: boolean) => {
    stop();
    setRunning(!loaded);
    setRows(loaded ? Object.fromEntries(DEVICES.map((d) => [d.id, d.id === "hive" && !hiveOnline ? NO_ANSWER : DONE])) : HALFWAY);
  };

  const install = () => {
    if (running) return;
    stop();
    setRunning(true);
    let finished = 0;
    const finish = () => {
      finished += 1;
      if (finished === DEVICES.length) setRunning(false);
    };
    for (const d of DEVICES) {
      patch(d.id, { state: "loading", note: "Waiting for it to answer" });
      if (d.id === "hive" && !hiveOnline) {
        later(d.answersAfter + 1800, () => {
          patch(d.id, NO_ANSWER);
          finish();
        });
        continue;
      }
      // The gate stalls for a moment at 60%, as real transfers do.
      const steps = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.6, 0.6, 0.7, 0.8, 0.9, 1];
      steps.forEach((p, k) => {
        later(d.answersAfter + k * d.pace, () => patch(d.id, { state: "loading", progress: p, note: `Sending ${Math.round(p * 100)}%` }));
      });
      later(d.answersAfter + steps.length * d.pace + 250, () => {
        patch(d.id, DONE);
        finish();
      });
    }
  };

  return (
    <>
      <div className="grid place-items-center px-4 py-10 sm:py-14">
        <section aria-labelledby="dml-title" className="w-full max-w-md rounded-xl border border-border bg-card p-4 shadow-xs sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 id="dml-title" className="text-sm font-medium">
                Firmware 7.4
              </h3>
              <p className="mt-0.5 text-[13px] text-muted-foreground">Three devices on the home network</p>
            </div>
            <Button size="sm" variant="secondary" loading={running} onClick={install}>
              {running ? "Installing" : "Install again"}
            </Button>
          </div>
          <ul className="mt-4 divide-y divide-border border-t border-border">
            {DEVICES.map((d) => {
              const row = rows[d.id]!;
              return (
                <li key={d.id} className="flex items-center gap-3 py-3">
                  <DotMatrixLoader
                    pattern={d.pattern}
                    state={row.state}
                    progress={row.progress}
                    size={36}
                    label={`Updating ${d.name}`}
                    doneLabel={`${d.name} is up to date`}
                    failedLabel={`${d.name} did not answer`}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm">{d.name}</p>
                    <p className="truncate text-[12.5px] text-muted-foreground">{d.model}</p>
                  </div>
                  <p
                    className={
                      row.state === "error"
                        ? "text-right text-[12.5px] text-red-600 dark:text-red-400"
                        : "text-right text-[12.5px] tabular-nums text-muted-foreground"
                    }
                  >
                    {row.note}
                  </p>
                </li>
              );
            })}
          </ul>
        </section>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Devices">
            <SegmentedControl
              aria-label="Devices"
              size="sm"
              value={running ? "loading" : "loaded"}
              onValueChange={(v) => show(v === "loaded")}
              options={[
                { value: "loading", label: "Loading" },
                { value: "loaded", label: "Loaded" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Beehive scale">
            <SegmentedControl
              aria-label="Beehive scale"
              size="sm"
              value={hiveOnline ? "on" : "off"}
              onValueChange={(v) => setHiveOnline(v === "on")}
              options={[
                { value: "on", label: "Reachable" },
                { value: "off", label: "Offline" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
