"use client";

import { useState } from "react";
import { Checkbox, CheckboxGroup } from "@/components/ui/some-uiux/checkbox";

export const title = "Checkbox";

const tools = [
  { value: "read", label: "Read files" },
  { value: "write", label: "Write files", description: "Edits stay in a branch until you approve them." },
  { value: "web", label: "Browse the web" },
  { value: "deploy", label: "Deploy", disabled: true },
];

export default function CheckboxExample() {
  const [checked, setChecked] = useState(true);
  const [mixed, setMixed] = useState(true);
  const [values, setValues] = useState<string[]>(["read"]);
  return (
    <div className="grid gap-8 sm:grid-cols-2">
      <div className="grid content-start gap-3">
        <Checkbox label="Checked" checked={checked} onChange={(e) => setChecked(e.target.checked)} />
        <Checkbox label="Indeterminate" indeterminate={mixed} onChange={() => setMixed(false)} />
        <Checkbox size="sm" label="Small" description="14px box with smaller text." defaultChecked />
        <Checkbox label="Disabled" disabled />
      </div>
      <CheckboxGroup legend="Tools this agent may use" description="You can change these per run." selectAll="All tools" options={tools} value={values} onValueChange={setValues} />
    </div>
  );
}
