"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Switch } from "@/components/ui/some-uiux/switch";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { UiSoundControl, UiSoundProvider, useUiSound } from "@/components/ui/some-uiux/ui-sounds/ui-sounds";
import { Fold } from "@/lib/some-uiux/motion";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "At the till";

const MENU = [
  { id: "flat", name: "Flat white", price: 4.2 },
  { id: "bun", name: "Cardamom bun", price: 3.6 },
  { id: "juice", name: "Apple juice", price: 3.9 },
];
const money = (n: number) => `€${n.toFixed(2)}`;

const Glyph = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);

function Counter({ declines }: { declines: boolean }) {
  const { play } = useUiSound();
  const [qty, setQty] = useState<Record<string, number>>({ flat: 2, bun: 1, juice: 0 });
  const [away, setAway] = useState(false);
  const [note, setNote] = useState(false);
  const [paying, setPaying] = useState(false);
  const [line, setLine] = useState<{ text: string; bad?: boolean } | null>(null);
  const total = MENU.reduce((sum, m) => sum + m.price * (qty[m.id] ?? 0), 0);

  const step = (id: string, by: number) => {
    setQty((q) => ({ ...q, [id]: Math.max(0, (q[id] ?? 0) + by) }));
    setLine(null);
  };
  const pay = async () => {
    setPaying(true);
    setLine({ text: "Waiting for the card…" });
    await new Promise((r) => setTimeout(r, 900));
    setPaying(false);
    if (declines) {
      setLine({ text: "The card was declined. Nothing was charged.", bad: true });
      play("error");
    } else {
      setLine({ text: `${money(total)} paid.` });
      setQty({});
      play("success");
    }
  };

  return (
    <section aria-label="Counter" className="mx-auto w-full max-w-sm rounded-2xl border bg-card text-card-foreground shadow-xs">
      <header className="flex items-center justify-between gap-3 border-b px-4 py-3">
        <h3 className="text-[14px] font-semibold tracking-[-0.01em]">Order 41</h3>
        <UiSoundControl showState />
      </header>
      <ul className="divide-y px-4">
        {MENU.map((m) => {
          const n = qty[m.id] ?? 0;
          return (
            <li key={m.id} className="flex items-center gap-3 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block text-[13.5px] leading-5 font-medium">{m.name}</span>
                <span className="block text-[12.5px] text-muted-foreground tabular-nums">{money(m.price)}</span>
              </span>
              <Button size="sm" variant="secondary" aria-label={`One ${m.name} fewer`} disabled={n === 0 || paying} onClick={() => step(m.id, -1)} icon={<Glyph><path d="M3.5 8h9" /></Glyph>} data-su-sound="tick" />
              <span aria-live="polite" className="w-5 text-center text-[14px] font-medium tabular-nums">
                {n}
              </span>
              <Button size="sm" variant="secondary" aria-label={`One more ${m.name}`} disabled={paying} onClick={() => step(m.id, 1)} icon={<Glyph><path d="M3.5 8h9M8 3.5v9" /></Glyph>} data-su-sound="tick" />
            </li>
          );
        })}
      </ul>
      <div className="border-t px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <Switch label="To take away" checked={away} onCheckedChange={setAway} />
          <Button size="sm" variant="ghost" aria-expanded={note} onClick={() => setNote(!note)}>
            {note ? "Hide details" : "Details"}
          </Button>
        </div>
        <Fold open={note}>
          <p className="pt-2.5 text-[13px] leading-relaxed text-muted-foreground">Ordered at 09:12 by Ines, table 6. No nuts in anything.</p>
        </Fold>
      </div>
      <footer className="border-t p-4">
        <Button size="lg" className="w-full" disabled={total === 0} loading={paying} onClick={() => void pay()} data-su-sound="none">
          Charge {money(total)}
        </Button>
        <p role="status" className={line?.bad ? "mt-2 min-h-5 text-center text-[13px] text-red-600 dark:text-red-400" : "mt-2 min-h-5 text-center text-[13px] text-muted-foreground"}>
          {line?.text ?? (away ? "Packed to go." : "For here.")}
        </p>
      </footer>
    </section>
  );
}

export default function AtTheTillExample() {
  const [reader, setReader] = useState("works");
  return (
    <>
      <UiSoundProvider auto>
        <Counter declines={reader === "declines"} />
      </UiSoundProvider>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Card reader">
            <SegmentedControl
              size="sm"
              aria-label="Card reader"
              value={reader}
              onValueChange={setReader}
              options={[
                { value: "works", label: "Accepts" },
                { value: "declines", label: "Declines" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
