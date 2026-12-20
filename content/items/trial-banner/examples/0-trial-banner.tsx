"use client";

import { useState, type ReactNode } from "react";
import { TrialBanner, type TrialLoss, type TrialVariant } from "@/components/ui/some-uiux/trial-banner/trial-banner";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Trial Banner";
export const flush = true;

const glyph = (d: ReactNode) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);

const LOSSES: TrialLoss[] = [
  {
    id: "kits",
    label: "Shared brand kits",
    detail: "6 kits",
    icon: glyph(
      <>
        <circle cx="8" cy="8" r="5.5" />
        <circle cx="6" cy="6.5" r="0.75" />
        <circle cx="9.75" cy="6" r="0.75" />
        <path d="M8.5 13.5c-1-1.25-.25-2.75 1.25-2.75h2" />
      </>,
    ),
  },
  {
    id: "guests",
    label: "Guest reviewers",
    detail: "9 guests",
    icon: glyph(
      <>
        <circle cx="6" cy="5.75" r="2.25" />
        <path d="M2.5 13c.4-2 1.8-3.25 3.5-3.25S9.1 11 9.5 13M10.75 4.25a2 2 0 0 1 0 3.75M12 9.9c.95.45 1.6 1.4 1.75 3.1" />
      </>,
    ),
  },
  {
    id: "history",
    label: "Version history past 30 days",
    detail: "since Jan",
    icon: glyph(
      <>
        <path d="M2.75 8a5.25 5.25 0 1 0 1.55-3.7" />
        <path d="M2.5 2.75v2.5H5M8 5.25V8l2 1.25" />
      </>,
    ),
  },
  {
    id: "print",
    label: "Print-ready export",
    icon: glyph(
      <>
        <path d="M4.5 6V2.75h7V6M4.5 11.5h-1.5a.75.75 0 0 1-.75-.75V6.75A.75.75 0 0 1 3 6h10a.75.75 0 0 1 .75.75v4a.75.75 0 0 1-.75.75h-1.5" />
        <path d="M4.5 9.5h7v4h-7z" />
      </>,
    ),
  },
];

const LEFT = { long: 12, last: 1, over: 0 } as const;
type Left = keyof typeof LEFT;
/** The trial's last day stays fixed; the days left move the "today" the example pretends it is. */
const ENDS = "2027-04-16";

export default function TrialBannerExample() {
  const [shape, setShape] = useState<TrialVariant>("banner");
  const [left, setLeft] = useState<Left>("long");
  const [fails, setFails] = useState(false);
  const [note, setNote] = useState("");
  // The banner keeps its paid state across day changes, as a real one would; the demo starts it over instead.
  // Other day changes keep the same banner, so the ring glides to the new share.
  const [paid, setPaid] = useState(false);
  const [round, setRound] = useState(0);
  const pickLeft = (v: Left) => {
    setLeft(v);
    if (paid) {
      setPaid(false);
      setRound((r) => r + 1);
    }
  };

  return (
    <div className="flex min-h-[420px] justify-center px-4 py-10">
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Shape">
            <SegmentedControl
              aria-label="Shape"
              size="sm"
              value={shape}
              onValueChange={(v) => setShape(v as TrialVariant)}
              options={[
                { value: "banner", label: "Banner" },
                { value: "card", label: "Card" },
                { value: "pill", label: "Pill" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Trial">
            <SegmentedControl
              aria-label="Days left"
              size="sm"
              value={left}
              onValueChange={(v) => pickLeft(v as Left)}
              options={[
                { value: "long", label: "12 days" },
                { value: "last", label: "Last day" },
                { value: "over", label: "Over" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Payment">
            <Switch checked={fails} onCheckedChange={setFails} label="Card is declined" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
      <div className={shape === "banner" ? "flex w-full max-w-[680px] flex-col gap-3" : "flex w-full max-w-[680px] flex-col items-center gap-3"}>
        <TrialBanner
          key={`${shape}-${fails}-${round}`}
          variant={shape}
          plan="Studio"
          fallback="Starter"
          daysLeft={LEFT[left]}
          trialDays={21}
          endsAt={ENDS}
          workspace="Fernhill Print Co."
          atStake="brand kits and guest reviews"
          losses={LOSSES}
          onUpgrade={(signal) => {
            const { promise, resolve, reject } = Promise.withResolvers<void>();
            const t = setTimeout(() => {
              if (fails) return reject(new Error("The card ending in 0417 was declined. Try a different card."));
              setPaid(true);
              setNote("Sample only: no card was charged.");
              resolve();
            }, 800);
            signal.addEventListener("abort", () => clearTimeout(t));
            return promise;
          }}
          onSeePlans={() => setNote("Plans would open here.")}
          onManageBilling={() => setNote("Billing settings would open here.")}
        />
        <p aria-live="polite" className="min-h-5 text-center text-[12.5px] text-muted-foreground">
          {note}
        </p>
      </div>
    </div>
  );
}
