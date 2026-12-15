"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ChipGroup, type ChipOption } from "@/components/ui/some-uiux/chip-group/chip-group";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Uncontrolled in a form";

const LANGUAGES: ChipOption[] = [
  { value: "en", label: "English" },
  { value: "vi", label: "Tiếng Việt" },
  { value: "es", label: "Español" },
  { value: "de", label: "Deutsch" },
  { value: "ja", label: "日本語" },
  { value: "pt", label: "Português (Brasil)" },
  { value: "fr", label: "Français" },
  { value: "ar", label: "العربية", disabled: true },
];

const CHANNELS: ChipOption[] = [
  { value: "chat", label: "Chat widget" },
  { value: "email", label: "Email replies" },
  { value: "voice", label: "Voice line" },
  { value: "sms", label: "A channel with a deliberately long name that has to truncate on a phone" },
];

const STATES = [
  { value: "default", label: "Default" },
  { value: "disabled", label: "Disabled" },
];

export default function UncontrolledFormExample() {
  const [state, setState] = useState("default");
  const [sent, setSent] = useState("");
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    setSent(`languages=${data.getAll("languages").join(",") || "none"} · channel=${data.getAll("channel").join(",") || "none"}`);
  };
  const disabled = state === "disabled";
  return (
    <>
      <form onSubmit={submit} className="mx-auto grid w-full max-w-md gap-5 p-5">
        <fieldset className="m-0 grid min-w-0 gap-2 border-0 p-0">
          <legend className="mb-2 text-[13px] font-medium">Languages the agent answers in</legend>
          <ChipGroup label="Languages" name="languages" options={LANGUAGES} defaultValue={["en", "vi"]} maxVisible={4} size="sm" disabled={disabled} />
        </fieldset>
        <fieldset className="m-0 grid min-w-0 gap-2 border-0 p-0">
          <legend className="mb-2 text-[13px] font-medium">Primary channel</legend>
          <ChipGroup label="Primary channel" name="channel" options={CHANNELS} multiple={false} defaultValue={["chat"]} disabled={disabled} />
        </fieldset>
        <div className="flex min-w-0 items-center gap-3">
          <Button type="submit" disabled={disabled}>
            Save
          </Button>
          <p className="min-w-0 truncate font-mono text-[12px] text-muted-foreground" aria-live="polite">
            {sent}
          </p>
        </div>
      </form>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={STATES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
