"use client";

import { useState, type ReactNode } from "react";
import { CardInput, EMPTY_CARD_INPUT, type CardInputDetails, type CardInputLayout, type CardInputValue } from "@/components/ui/some-uiux/card-input/card-input";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Card Input";
export const flush = true;

const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="-ml-0.5">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <Button variant="secondary" size="sm" aria-pressed={on} icon={on ? <Check /> : undefined} className={on ? PRESSED : UNPRESSED} onClick={onClick}>
      {children}
    </Button>
  );
}

const TEST_CARDS: { label: string; value: CardInputValue }[] = [
  { label: "Visa", value: { number: "4242 4242 4242 4242", expiry: "08 / 29", cvc: "123" } },
  { label: "Amex", value: { number: "3782 822463 10005", expiry: "11 / 28", cvc: "4021" } },
  { label: "A typo", value: { number: "4242 4242 4242 4241", expiry: "08 / 29", cvc: "123" } },
];

type Size = "sm" | "md" | "lg";

export default function CardInputExample() {
  const [layout, setLayout] = useState<CardInputLayout>("split");
  const [size, setSize] = useState<Size>("md");
  const [askName, setAskName] = useState(false);
  const [disabled, setDisabled] = useState(false);
  const [value, setValue] = useState<CardInputValue>(EMPTY_CARD_INPUT);
  const [details, setDetails] = useState<CardInputDetails | null>(null);
  const [saved, setSaved] = useState<{ brand: string; last4: string; expiry: string }>({ brand: "Mastercard", last4: "4444", expiry: "02 / 27" });
  const [showErrors, setShowErrors] = useState(false);

  const reset = () => {
    setValue(EMPTY_CARD_INPUT);
    setDetails(null);
    setShowErrors(false);
    setSaved({ brand: "Mastercard", last4: "4444", expiry: "02 / 27" });
  };

  const save = () => {
    if (!details?.complete) {
      setShowErrors(true);
      return;
    }
    setSaved({ brand: details.brand.label, last4: details.last4, expiry: value.expiry });
    setValue(EMPTY_CARD_INPUT);
    setDetails(null);
    setShowErrors(false);
  };

  const exp = details?.expiry;
  const facts = [
    { k: "Brand", v: details && details.brand.brand !== "unknown" ? details.brand.label : "-" },
    { k: "Last 4", v: details?.last4 || "-" },
    { k: "Expires", v: exp ? `${String(exp.month).padStart(2, "0")} / ${String(exp.year).slice(-2)}` : "-" },
    { k: "Ready", v: details?.complete ? "Yes" : "Not yet" },
  ];

  return (
    <>
      <div className="flex justify-center px-4 py-12">
        <div className="w-full max-w-[460px] rounded-2xl border border-border bg-card p-5 shadow-xs">
          <h3 className="text-[15px] font-medium">Payment method</h3>
          <p className="mt-1 text-[13px] text-muted-foreground">Orchard &amp; Pine, Studio plan. Your next bill is $48 on 3 Jan.</p>
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-medium">
                {saved.brand} ending {saved.last4}
              </p>
              <p className="text-[12px] text-muted-foreground">Expires {saved.expiry}</p>
            </div>
            <span className="rounded-md bg-background px-1.5 py-0.5 text-[11.5px] text-muted-foreground">On file</span>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-end gap-x-1 gap-y-1">
            <span className="mr-1 text-[12px] text-muted-foreground">Fill a test card</span>
            {TEST_CARDS.map((c) => (
              <Button
                key={c.label}
                variant="quiet"
                size="xs"
                disabled={disabled}
                onClick={() => {
                  setValue(c.value);
                  setShowErrors(true);
                }}
              >
                {c.label}
              </Button>
            ))}
          </div>
          <CardInput
            className="mt-3"
            layout={layout}
            size={size}
            askName={askName}
            disabled={disabled}
            showErrors={showErrors}
            value={value}
            onChange={(v, d) => {
              setValue(v);
              setDetails(d);
            }}
          />
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-border pt-4 sm:grid-cols-4">
            {facts.map((f) => (
              <div key={f.k} className="min-w-0">
                <dt className="text-[11.5px] text-muted-foreground">{f.k}</dt>
                <dd className="mt-0.5 truncate text-[12.5px] font-medium tabular-nums">{f.v}</dd>
              </div>
            ))}
          </dl>
          <Button className="mt-5" disabled={disabled} onClick={save}>
            Save card
          </Button>
        </div>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Layout">
            <SegmentedControl
              aria-label="Layout"
              size="sm"
              value={layout}
              onValueChange={(v) => setLayout(v as CardInputLayout)}
              options={[
                { value: "split", label: "Split" },
                { value: "inline", label: "Inline" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Size">
            <SegmentedControl
              aria-label="Size"
              size="sm"
              value={size}
              onValueChange={(v) => setSize(v as Size)}
              options={[
                { value: "sm", label: "Sm" },
                { value: "md", label: "Md" },
                { value: "lg", label: "Lg" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Toggle on={askName} onClick={() => setAskName((v) => !v)}>
              Name on card
            </Toggle>
            <Toggle on={disabled} onClick={() => setDisabled((v) => !v)}>
              Disabled
            </Toggle>
          </div>
          <Button variant="secondary" size="sm" onClick={reset}>
            Start over
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
