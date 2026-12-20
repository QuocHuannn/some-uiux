"use client";

import { useEffect, useRef, useState } from "react";
import { Sparkles } from "lucide-react";
import { TapCoin, type TapCoinMetal } from "@/components/ui/some-uiux/tap-coin/tap-coin";
import { Odometer } from "@/lib/some-uiux/motion";
import { Progress } from "@/components/ui/some-uiux/progress";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Tap coin";
export const flush = true;

const MAX_ENERGY = 30;
const fmt = new Intl.NumberFormat("en-US");

export default function TapCoinExample() {
  const [metal, setMetal] = useState<TapCoinMetal>("gold");
  const [perTap, setPerTap] = useState(1);
  const [sparks, setSparks] = useState(1280);
  const [energy, setEnergy] = useState(MAX_ENERGY);
  const [said, setSaid] = useState("");
  const boxRef = useRef<HTMLDivElement>(null);
  const sayTimer = useRef<number | undefined>(undefined);

  // One charge comes back every 1.2 s, only while the card is on screen and the tab is visible.
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    let visible = true;
    let id: number | undefined;
    const sync = () => {
      window.clearInterval(id);
      id = undefined;
      if (visible && !document.hidden) id = window.setInterval(() => setEnergy((e) => Math.min(MAX_ENERGY, e + 1)), 1200);
    };
    const io = new IntersectionObserver(([e]) => ((visible = e.isIntersecting), sync()));
    io.observe(el);
    document.addEventListener("visibilitychange", sync);
    sync();
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", sync);
      window.clearInterval(id);
    };
  }, []);

  useEffect(() => () => window.clearTimeout(sayTimer.current), []);

  const tap = (n: number) => {
    setSparks((s) => {
      const next = s + n;
      // Announce the balance once the taps stop, not once per tap.
      window.clearTimeout(sayTimer.current);
      sayTimer.current = window.setTimeout(() => setSaid(`${fmt.format(next)} sparks`), 700);
      return next;
    });
    setEnergy((e) => Math.max(0, e - 1));
  };

  const empty = energy === 0;

  return (
    <>
      <div ref={boxRef} className="grid place-items-center px-4 py-10 sm:py-12">
        <div className="grid w-full max-w-72 justify-items-center gap-7">
          <div className="text-center">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">Sparks</p>
            <p className="mt-1 text-4xl font-semibold tracking-tight">
              <Odometer value={sparks} format={(n) => fmt.format(n)} />
            </p>
          </div>
          <TapCoin size={184} metal={metal} amount={perTap} disabled={empty} onTap={tap} aria-label={`Collect ${perTap} ${perTap === 1 ? "spark" : "sparks"}`} aria-describedby="tc-energy-note">
            <Sparkles strokeWidth={2.25} />
          </TapCoin>
          <div className="grid w-full gap-1.5">
            <Progress label="Charge" value={energy} max={MAX_ENERGY} valueLabel="top" format={(v) => `${v} / ${MAX_ENERGY}`} tone={empty ? "warning" : "neutral"} />
            <p id="tc-energy-note" className="min-h-5 text-[12.5px] text-muted-foreground">
              {empty ? "Out of charge. It refills by itself." : "Each tap spends one charge."}
            </p>
          </div>
          <p role="status" className="sr-only">
            {said}
          </p>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Metal">
            <SegmentedControl
              aria-label="Metal"
              size="sm"
              value={metal}
              onValueChange={(v) => setMetal(v as TapCoinMetal)}
              options={[
                { value: "gold", label: "Gold" },
                { value: "silver", label: "Silver" },
                { value: "primary", label: "Primary" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Per tap">
            <SegmentedControl
              aria-label="Per tap"
              size="sm"
              value={String(perTap)}
              onValueChange={(v) => setPerTap(Number(v))}
              options={[
                { value: "1", label: "1" },
                { value: "5", label: "5" },
                { value: "25", label: "25" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
