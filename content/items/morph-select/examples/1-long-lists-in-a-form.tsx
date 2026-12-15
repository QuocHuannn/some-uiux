"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { MorphSelect, type MorphSelectItem } from "@/components/ui/some-uiux/morph-select/morph-select";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Long lists in a form";

const zone = (value: string, label: string, meta: string, keywords?: string, disabled?: boolean) => ({ value, label, meta, keywords, disabled });
const ZONES: MorphSelectItem[] = [
  zone("utc", "Coordinated Universal Time", "UTC", "gmt zulu"),
  {
    label: "Americas",
    options: [
      zone("la", "Los Angeles", "−8:00", "pacific pst"),
      zone("denver", "Denver", "−7:00", "mountain"),
      zone("chicago", "Chicago", "−6:00", "central"),
      zone("ny", "New York", "−5:00", "eastern est"),
      zone("sp", "São Paulo", "−3:00", "brazil"),
    ],
  },
  {
    label: "Europe and Africa",
    options: [
      zone("london", "London", "+0:00", "uk bst"),
      zone("lisbon", "Lisbon", "+0:00", "portugal"),
      zone("berlin", "Berlin", "+1:00", "germany cet"),
      zone("lagos", "Lagos", "+1:00", "nigeria"),
      zone("athens", "Athens", "+2:00", "greece"),
      zone("nairobi", "Nairobi", "+3:00", "kenya"),
    ],
  },
  {
    label: "Asia and Pacific",
    options: [
      zone("dubai", "Dubai", "+4:00", "uae"),
      zone("kolkata", "Kolkata", "+5:30", "india ist"),
      zone("hcm", "Ho Chi Minh City", "+7:00", "vietnam saigon"),
      zone("singapore", "Singapore", "+8:00"),
      zone("tokyo", "Tokyo", "+9:00", "japan"),
      zone("sydney", "Sydney", "+10:00", "australia"),
      zone("chatham", "Chatham Islands (a long name that has to truncate in the trigger)", "+12:45", "new zealand"),
      zone("kiritimati", "Kiritimati", "+14:00", "line islands", true),
    ],
  },
];

const MODELS: MorphSelectItem[] = [
  { value: "fast", label: "Fast", meta: "1×" },
  { value: "balanced", label: "Balanced", meta: "3×" },
  { value: "deep", label: "Deep reasoning", meta: "8×" },
  { value: "legacy", label: "Legacy (retired)", meta: "—", disabled: true },
];

const CONTROLS = [
  { value: "uncontrolled", label: "Uncontrolled" },
  { value: "controlled", label: "Controlled" },
];

export default function LongListsExample() {
  const [mode, setMode] = useState("uncontrolled");
  const [tz, setTz] = useState<string | null>("hcm");
  const [sent, setSent] = useState<string | null>(null);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSent(JSON.stringify(Object.fromEntries(data.entries())));
  };
  return (
    <>
      <form onSubmit={submit} className="mx-auto grid w-full max-w-sm gap-5 p-5">
        {mode === "controlled" ? (
          <MorphSelect key="c" label="Time zone" name="timeZone" items={ZONES} value={tz} onValueChange={setTz} searchPlaceholder="City, country or offset" />
        ) : (
          <MorphSelect key="u" label="Time zone" name="timeZone" items={ZONES} defaultValue="hcm" searchPlaceholder="City, country or offset" />
        )}
        <MorphSelect label="Default model" name="model" items={MODELS} placeholder="Choose a model" size="sm" />
        {mode === "controlled" && (
          <div className="flex flex-wrap gap-2">
            {["utc", "tokyo", "ny"].map((v) => (
              <Button key={v} type="button" size="sm" variant="secondary" onClick={() => setTz(v)}>
                Set {v === "utc" ? "UTC" : v === "ny" ? "New York" : "Tokyo"}
              </Button>
            ))}
          </div>
        )}
        <div className="flex items-center gap-3">
          <Button type="submit">Save settings</Button>
          <p role="status" className="min-w-0 truncate font-mono text-[12px] text-muted-foreground">
            {sent ?? ""}
          </p>
        </div>
      </form>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Time zone">
            <SegmentedControl aria-label="Time zone" size="sm" value={mode} onValueChange={setMode} options={CONTROLS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
