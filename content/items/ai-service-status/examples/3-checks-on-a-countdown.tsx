"use client";

import { useMemo, useRef, useState } from "react";
import { AiServiceStatus, type StatusService } from "@/components/ui/some-uiux/ai-service-status/ai-service-status";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { OPEN, PAST, makeServices } from "./0-ai-service-status";

export const title = "Checks on a countdown";

/** The latest p50 drifts a little on every check, so the row figures visibly move. */
function withDrift(services: StatusService[], check: number): StatusService[] {
  return services.map((s, i) => {
    const p50 = [...s.latency.p50];
    const last = p50[p50.length - 1] ?? 0;
    p50[p50.length - 1] = Math.round(last * (1 + (((check * 7 + i * 3) % 9) - 4) / 50));
    return { ...s, latency: { ...s.latency, p50 } };
  });
}

export default function ChecksOnACountdownExample() {
  const [failNext, setFailNext] = useState(false);
  const failRef = useRef(false);
  const check = useRef(0);
  const first = useMemo(() => makeServices(PAST), []);

  return (
    <>
      <AiServiceStatus
        title="Northwind AI"
        services={first}
        incidents={PAST}
        latencyInRow
        refresh={{
          every: 8000,
          // A stand-in for your status endpoint: an incident opens on the second check and closes on the fourth. Nothing is fetched.
          onRefresh: async (signal) => {
            await new Promise<void>((resolve, reject) => {
              const t = setTimeout(resolve, 700);
              signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
            });
            if (failRef.current) {
              failRef.current = false;
              setFailNext(false);
              throw new Error("The status feed did not answer.");
            }
            const n = ++check.current % 4;
            const incidents = n === 2 || n === 3 ? [OPEN, ...PAST] : PAST;
            return { incidents, services: withDrift(makeServices(incidents), check.current) };
          },
        }}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Failure">
            <Switch
              checked={failNext}
              onCheckedChange={(on) => {
                failRef.current = on;
                setFailNext(on);
              }}
              label="Make the next check fail"
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
