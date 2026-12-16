"use client";

import { useRef, useState } from "react";
import { CardMirrorForm, type CardMirrorFormHandle, type CardMirrorSample } from "@/components/ui/some-uiux/card-mirror-form/card-mirror-form";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Card Mirror Form";
export const flush = true;

/** Made-up numbers that pass the checksum. The last one is refused by this demo's onSubmit. */
const SAMPLES: { label: string; card: CardMirrorSample }[] = [
  { label: "16 digits", card: { number: "4518730092163376", name: "Teodora Vance", expiry: "0829", cvc: "614" } },
  { label: "15 digits", card: { number: "379261504488124", name: "Kwame Asante", expiry: "1127", cvc: "2085" } },
  { label: "Refused", card: { number: "5229067133500192", name: "Lior Ben-Ami", expiry: "0328", cvc: "907" } },
];
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function CardMirrorFormExample() {
  const form = useRef<CardMirrorFormHandle>(null);
  const [mask, setMask] = useState(true);
  return (
    <>
      <div className="mx-auto w-full max-w-[880px] px-4 py-10 sm:px-8 sm:py-14">
        <CardMirrorForm
          ref={form}
          title="Glaze workshop, two Saturdays"
          issuer="Kestrel Savings"
          submitLabel="Pay €135.00"
          pendingLabel="Paying €135.00"
          successLabel="Paid, see you at the studio"
          maskNumber={mask}
          onSubmit={async (card) => {
            await wait(1100);
            if (card.last4 === "0192") throw new Error("The bank refused this card. Try another one.");
          }}
          footer={<p className="text-[12.5px] text-muted-foreground">Practice form for the docs. Card details stay in your browser.</p>}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Type a sample">
            <div className="flex flex-wrap gap-1.5">
              {SAMPLES.map((s) => (
                <Button key={s.label} variant="secondary" size="sm" onClick={() => void form.current?.fill(s.card)}>
                  {s.label}
                </Button>
              ))}
              <Button variant="ghost" size="sm" onClick={() => form.current?.reset()}>
                Clear
              </Button>
            </div>
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" size="sm" aria-pressed={mask} className={mask ? PRESSED : UNPRESSED} onClick={() => setMask((m) => !m)}>
            Mask number
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
