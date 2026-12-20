"use client";

import { useState } from "react";
import { Annunciator, type AnnunciatorLamp } from "@/components/ui/some-uiux/annunciator/annunciator";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Kiln with a shift log";

const LAMPS: Omit<AnnunciatorLamp, "active">[] = [
  { id: "over", label: "Over-fire", tone: "warning" },
  { id: "flame", label: "Flame out", tone: "warning" },
  { id: "gas", label: "Gas pressure low", tone: "caution" },
  { id: "draft", label: "Draft weak", tone: "caution" },
  { id: "vent", label: "Vent open", tone: "advisory" },
  { id: "cone", label: "Cone 6 reached", tone: "advisory" },
  { id: "burner", label: "Burners lit", tone: "normal" },
  { id: "hold", label: "Soak hold", tone: "normal" },
];

const SCRIPT: Record<string, boolean>[] = [
  { burner: true },
  { burner: true, draft: true },
  { burner: true, draft: true, gas: true },
  { burner: true, gas: true, vent: true },
  { burner: true, hold: true, vent: true, cone: true },
];

export default function AcknowledgeLogExample() {
  const [step, setStep] = useState(0);
  const [log, setLog] = useState<string[]>([]);
  const on = SCRIPT[step];
  const lamps = LAMPS.map((l) => ({ ...l, active: !!on[l.id] }));
  return (
    <div className="grid place-items-center px-4 py-10 sm:py-14">
      <div className="grid w-full max-w-2xl gap-4">
        <Annunciator
          label="Kiln 2 alarms"
          columns={4}
          lamps={lamps}
          onAcknowledge={(ids) => {
            const names = ids.map((id) => LAMPS.find((l) => l.id === id)?.label).join(", ");
            setLog((l) => [`Stage ${step + 1}: acknowledged ${names}`, ...l].slice(0, 5));
          }}
        />
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => setStep((s) => (s + 1) % SCRIPT.length)}>
            Advance the firing
          </Button>
          <span className="text-[12.5px] text-muted-foreground tabular-nums">
            Stage {step + 1} of {SCRIPT.length}
          </span>
        </div>
        <section aria-labelledby="kiln-log" className="rounded-lg border border-border bg-card p-3">
          <h3 id="kiln-log" className="text-[12.5px] font-medium text-muted-foreground">
            Shift log
          </h3>
          {log.length ? (
            <ol className="mt-1.5 grid gap-1 text-[13px]">
              {log.map((line, i) => (
                <li key={`${i}-${line}`}>{line}</li>
              ))}
            </ol>
          ) : (
            <p className="mt-1.5 text-[13px] text-muted-foreground">Nothing acknowledged yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}
