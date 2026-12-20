"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { TimezonePicker } from "@/components/ui/some-uiux/timezone-picker/timezone-picker";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Timezone Picker";

const OFFICES = ["Europe/Lisbon", "America/Sao_Paulo", "Asia/Saigon", "Australia/Adelaide", "Asia/Kathmandu", "America/St_Johns"];

export default function TimezonePickerExample() {
  const [group, setGroup] = useState<"region" | "offset" | "none">("region");
  const [clock, setClock] = useState<"locale" | "12" | "24">("locale");
  const [home, setHome] = useState("Asia/Ho_Chi_Minh");
  const [office, setOffice] = useState("");
  const [tried, setTried] = useState(false);
  const cycle = clock === "locale" ? undefined : clock === "12" ? 12 : 24;
  return (
    <>
      <div className="mx-auto grid w-full max-w-md gap-3 p-4 sm:p-5">
        <FormField label="Your time zone" hint={<>Saved as <code className="font-mono text-foreground">{home || "nothing yet"}</code>. Try searching “+5:45”, “pacific” or “Lisbon”.</>}>
          <TimezonePicker value={home} onValueChange={setHome} groupBy={group} hourCycle={cycle} />
        </FormField>
        <FormField label="Office" required hint="Only the six offices; Asia/Saigon is read as Asia/Ho_Chi_Minh." error={tried && !office ? "Choose the office this person reports to." : undefined}>
          <TimezonePicker value={office} onValueChange={setOffice} timeZones={OFFICES} groupBy="none" showDeviceZone={false} hourCycle={cycle} placeholder="Choose an office" />
        </FormField>
        <Button variant="secondary" size="sm" className="mt-1 justify-self-start" onClick={() => setTried(true)}>
          Check the form
        </Button>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Group by">
            <SegmentedControl aria-label="Group by" size="sm" value={group} onValueChange={(v) => setGroup(v as typeof group)} options={[{ value: "region", label: "Region" }, { value: "offset", label: "Offset" }, { value: "none", label: "None" }]} />
          </PanelRow>
          <PanelRow label="Clock">
            <SegmentedControl aria-label="Clock" size="sm" value={clock} onValueChange={(v) => setClock(v as typeof clock)} options={[{ value: "locale", label: "Locale" }, { value: "12", label: "12-hour" }, { value: "24", label: "24-hour" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
