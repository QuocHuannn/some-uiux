"use client";

import { useRef, useState, type ReactNode } from "react";
import { InterestPicker, type InterestOption } from "@/components/ui/some-uiux/interest-picker/interest-picker";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Street newsletter";

const Glyph = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {children}
  </svg>
);
const TOPICS: InterestOption[] = [
  { value: "roads", label: "Roadworks", icon: <Glyph><path d="M8 2.5 5 13.5h6ZM6.3 8.5h3.4M3 13.5h10" /></Glyph> },
  { value: "market", label: "Market days", icon: <Glyph><path d="M3 6.5h10L12 3H4ZM4 6.5v7h8v-7M6.5 13.5v-3.5h3v3.5" /></Glyph> },
  { value: "bins", label: "Bin days", icon: <Glyph><path d="M3.5 4.5h9M5 4.5l.6 9h4.8l.6-9M6.5 4.5v-2h3v2" /></Glyph> },
  { value: "park", label: "The park", icon: <Glyph><path d="M8 13.5V8M8 10.5l2.5-2M8 2.5c-2.6 0-4 1.8-4 3.7S5.6 9.5 8 9.5s4-1.4 4-3.3-1.4-3.7-4-3.7Z" /></Glyph> },
  { value: "school", label: "School news", icon: <Glyph><path d="M8 3 2 6l6 3 6-3ZM4.5 7.5v3.2c2 1.7 5 1.7 7 0V7.5" /></Glyph> },
  { value: "lost", label: "Lost and found pets", icon: <Glyph><circle cx="4.2" cy="7" r="1.1" /><circle cx="6.6" cy="4.3" r="1.1" /><circle cx="9.4" cy="4.3" r="1.1" /><circle cx="11.8" cy="7" r="1.1" /><path d="M8 7.8c-1.7 0-3 1.7-3 3.2 0 1.8 1.7 1.7 3 1.7s3 .1 3-1.7c0-1.5-1.3-3.2-3-3.2Z" /></Glyph> },
  { value: "music", label: "Evenings out", icon: <Glyph><path d="M6 12V3.5l6-1V11" /><circle cx="4.5" cy="12" r="1.5" /><circle cx="10.5" cy="11" r="1.5" /></Glyph> },
];

export default function StreetNewsletterExample() {
  const [link, setLink] = useState("works");
  const works = useRef(true);
  const [sent, setSent] = useState("");
  return (
    <>
      <div className="mx-auto w-full max-w-md">
        <InterestPicker
          title="Three things to hear about"
          description="One email on Friday, with only what you pick here."
          options={TOPICS}
          min={1}
          max={3}
          defaultValue={["bins", "market"]}
          continueLabel="Sign me up"
          onValueChange={() => setSent("")}
          onContinue={async (picks) => {
            setSent("");
            await new Promise((r) => setTimeout(r, 800));
            if (!works.current) throw new Error("offline");
            setSent(`Signed up for ${picks.length === 1 ? "one topic" : `${picks.length} topics`}. The next email is on Friday.`);
          }}
        />
        <p role="status" className="mt-3 min-h-5 px-1 text-[13px] text-muted-foreground">
          {sent}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Connection">
            <SegmentedControl
              size="sm"
              aria-label="Connection"
              value={link}
              onValueChange={(v) => {
                setLink(v);
                works.current = v === "works";
              }}
              options={[
                { value: "works", label: "Works" },
                { value: "down", label: "Down" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
