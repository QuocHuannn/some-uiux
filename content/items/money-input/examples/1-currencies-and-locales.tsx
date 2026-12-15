"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { MoneyInput } from "@/components/ui/some-uiux/money-input/money-input";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Currencies and locales";

const LOCALES = [
  { value: "en-US", label: "en-US" },
  { value: "de-DE", label: "de-DE" },
  { value: "fr-FR", label: "fr-FR" },
  { value: "ja-JP", label: "ja-JP" },
];

export default function CurrenciesExample() {
  const [locale, setLocale] = useState("de-DE");
  const [tip, setTip] = useState<number | null>(null);
  return (
    <>
      <div className="mx-auto grid w-full max-w-sm gap-6 p-5">
        <MoneyInput label={`Payout (${locale} formatting)`} locale={locale} defaultCurrency="EUR" defaultValue={1234567} quickAdd={[100, 1000]} description="Paste 1.234,56 €, $1,234.56 or 1234.5: separators are read from the text." />
        <MoneyInput
          label="Tip per task"
          // A dollar amount in an English interface: this one stays en-US whatever the Locale control says.
          locale="en-US"
          currencies={["USD"]}
          value={tip}
          onValueChange={setTip}
          quickAdd={[]}
          max={2000}
          error={tip !== null && tip < 50 ? "Tips under half a dollar cost more in fees than they pay." : undefined}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Locale">
            <SegmentedControl aria-label="Locale" size="sm" value={locale} onValueChange={setLocale} options={LOCALES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
