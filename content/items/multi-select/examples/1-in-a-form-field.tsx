"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { MultiSelect, type MultiSelectOption } from "@/components/ui/some-uiux/multi-select/multi-select";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "In a Form Field";

const PEOPLE: MultiSelectOption[] = [
  { value: "olivia", label: "Olivia Bennett", description: "Design systems" },
  { value: "tomas", label: "Tomas Ortega", description: "Frontend" },
  { value: "priya", label: "Priya Raman", description: "Evals and quality" },
  { value: "theo", label: "Theo Park", description: "Platform" },
  { value: "lena", label: "Lena Fischer", description: "Out until Monday", disabled: true },
  { value: "sam", label: "Sam Okafor", description: "Security" },
];
const CHANNELS: MultiSelectOption[] = [
  { value: "email", label: "Email" },
  { value: "chat", label: "Team chat" },
  { value: "mobile", label: "Mobile push" },
];

const LIMITS = [
  { value: "3", label: "Up to 3" },
  { value: "none", label: "No limit" },
];

export default function FormFieldExample() {
  const [limit, setLimit] = useState("3");
  const [reviewers, setReviewers] = useState<string[]>([]);
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState("");
  const error = tried && reviewers.length === 0 ? "Add at least one reviewer." : undefined;
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    const data = new FormData(e.currentTarget);
    setSent(reviewers.length ? `reviewers=${data.getAll("reviewers").join(",")} · notify=${data.getAll("notify").join(",") || "none"}` : "");
  };
  return (
    <>
      <form noValidate onSubmit={submit} className="mx-auto grid w-full max-w-sm gap-2 p-5">
        <FormField label="Reviewers" required error={error} hint={limit === "3" ? "Up to three people." : "Everyone you add gets a request."}>
          <MultiSelect name="reviewers" options={PEOPLE} value={reviewers} onValueChange={setReviewers} max={limit === "3" ? 3 : undefined} placeholder="Add reviewers" />
        </FormField>
        <FormField label="Notify by" optional hint="Where review requests reach you.">
          <MultiSelect name="notify" options={CHANNELS} defaultValue={["email"]} maxVisible={3} />
        </FormField>
        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit">Request review</Button>
          <Button type="button" variant="ghost" onClick={() => setReviewers(["olivia", "tomas", "priya"])}>
            Use last reviewers
          </Button>
        </div>
        <p className="m-0 min-h-[18px] truncate font-mono text-[12px] text-muted-foreground" aria-live="polite">
          {sent}
        </p>
      </form>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Limit">
            <SegmentedControl aria-label="Limit" size="sm" value={limit} onValueChange={setLimit} options={LIMITS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
