"use client";

import { useState } from "react";
import { CookieConsent, DEFAULT_CONSENT_CATEGORIES, type ConsentCategory } from "@/components/ui/some-uiux/blocks/consent/cookie-consent";
import { openCookiePreferences } from "@/components/ui/some-uiux/blocks/consent/consent-utils";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Cookie Consent";
export const flush = true;

const FOUR: ConsentCategory[] = [
  ...DEFAULT_CONSENT_CATEGORIES,
  { id: "preferences", label: "Preferences", description: "Remember choices such as language and layout between visits." },
];

export default function CookieConsentExample() {
  const [count, setCount] = useState<"three" | "four">("three");
  const [policy, setPolicy] = useState(true);
  const [round, setRound] = useState(0);

  return (
    <>
      <div className="flex flex-col gap-4 px-[66px] pt-[16px] pb-4">
        <div aria-hidden="true" className="flex flex-col gap-2 rounded-xl border border-dashed p-4">
          <span className="h-3 w-2/5 rounded-[4px] bg-muted" />
          <span className="h-[9px] w-full rounded-[3px] bg-muted" />
          <span className="h-[9px] w-[82%] rounded-[3px] bg-muted" />
        </div>
        <CookieConsent
          key={`${round}-${count}`}
          inline
          storageKey={null}
          categories={count === "four" ? FOUR : DEFAULT_CONSENT_CATEGORIES}
          policy={policy ? { label: "Cookie policy", href: "#cookies" } : undefined}
        />
        <button type="button" onClick={() => openCookiePreferences()} className="self-start text-[13px] text-muted-foreground underline underline-offset-4 hover:text-foreground">
          Cookie settings
        </button>
      </div>
      <ExamplePanel>
        <div className="flex items-center justify-between gap-3">
          <PanelControls>
            <PanelRow label="Categories">
              <SegmentedControl
                aria-label="Categories"
                size="sm"
                value={count}
                onValueChange={(v) => setCount(v as "three" | "four")}
                options={[
                  { value: "three", label: "Three" },
                  { value: "four", label: "Four" },
                ]}
              />
            </PanelRow>
          </PanelControls>
        </div>
        <div className="flex items-center justify-between gap-3">
          <Toggle size="sm" variant="outline" pressed={policy} onPressedChange={setPolicy}>
            Policy link
          </Toggle>
          <Button size="sm" variant="secondary" onClick={() => setRound((r) => r + 1)}>
            Ask again
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
