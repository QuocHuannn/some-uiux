"use client";

import { useRef, useState } from "react";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { ProgressSubmit } from "@/components/ui/some-uiux/progress-submit/progress-submit";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Hiring the hall";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function HiringTheHallExample() {
  const [part, setPart] = useState("");
  const [what, setWhat] = useState("");
  const [mail, setMail] = useState("");
  const [link, setLink] = useState("works");
  const works = useRef(true);
  return (
    <>
      <form className="mx-auto w-full max-w-md rounded-2xl border bg-card p-4 shadow-xs sm:p-5">
        <h3 className="text-[16px] font-semibold tracking-[-0.01em]">Ask for the hall on 6 February</h3>
        <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">Mrs Okafor holds the keys and answers within two days.</p>
        <div className="mt-4 grid gap-4">
          <div id="hall-part">
            <RadioGroup
              legend="Which part of the day?"
              value={part}
              onValueChange={setPart}
              options={[
                { value: "morning", label: "Morning", description: "9:00 to 13:00, €60" },
                { value: "afternoon", label: "Afternoon", description: "14:00 to 18:00, €60" },
                { value: "evening", label: "Evening", description: "19:00 to 23:30, €110" },
              ]}
            />
          </div>
          <FormField label="What is it for?" id="hall-what">
            <Input value={what} onChange={(e) => setWhat(e.target.value)} placeholder="A seventieth birthday, about 40 people" />
          </FormField>
          <FormField label="E-mail for the answer" id="hall-mail">
            <Input type="email" required value={mail} onChange={(e) => setMail(e.target.value)} autoComplete="email" />
          </FormField>
        </div>
        <ProgressSubmit
          className="mt-4"
          steps={[
            { done: !!part, reason: "Pick a part of the day", target: "hall-part" },
            { done: !!what.trim(), reason: "Say what it is for", target: "hall-what" },
            { done: !!mail.trim(), reason: "Add your e-mail", target: "hall-mail" },
          ]}
          doneLabel="Asked. You will hear by Sunday"
          onAction={async () => {
            await wait(900);
            if (!works.current) throw new Error("offline");
          }}
        >
          Ask for the hall
        </ProgressSubmit>
      </form>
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
