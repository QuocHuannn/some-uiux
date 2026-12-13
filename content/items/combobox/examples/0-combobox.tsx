"use client";

import { useId, type ReactNode } from "react";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Combobox, type ComboboxOption } from "@/components/ui/some-uiux/combobox";

export const title = "Combobox";

const models: ComboboxOption[] = [
  { value: "atlas-max", label: "Atlas Max 5", group: "Atlas Labs" },
  { value: "atlas", label: "Atlas 5", group: "Atlas Labs" },
  { value: "atlas-mini", label: "Atlas Mini 5", group: "Atlas Labs" },
  { value: "nova", label: "Nova 5", group: "Nova AI" },
  { value: "nova-mini", label: "Nova 5 Mini", group: "Nova AI" },
  { value: "lumen", label: "Lumen 2 Pro", group: "Lumen" },
];

const tools: ComboboxOption[] = [
  { value: "web", label: "Web search" },
  { value: "code", label: "Code interpreter" },
  { value: "files", label: "File reader" },
  { value: "browser", label: "Browser" },
  { value: "shell", label: "Shell", description: "Runs in a sandbox." },
];

const person = (value: string, label: string, hue: string): ComboboxOption => ({
  value,
  label,
  avatar: <Avatar label={label} size="xs" hue={hue} decorative />,
});
const people: ComboboxOption[] = [
  person("noor", "Noor Haddad", "#6d5bd0"),
  person("tessa", "Tessa Brandt", "#1f8a5b"),
  person("kenji", "Kenji Mori", "#c2410c"),
  person("ana", "Ana Costa", "#0e7490"),
  person("liam", "Liam Okafor", "#b45309"),
];

function Field({ label, hint, children }: { label: string; hint: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div className="grid content-start gap-1.5">
      <label htmlFor={id} className="text-[13px] font-medium">
        {label}
      </label>
      {children(id)}
      <p className="text-[12px] text-muted-foreground">{hint}</p>
    </div>
  );
}

export default function ComboboxExample() {
  return (
    <div className="grid gap-6 sm:grid-cols-3">
      <Field label="Model" hint="Searchable, grouped.">
        {(id) => <Combobox id={id} options={models} defaultValue="atlas" searchable placeholder="Choose a model" />}
      </Field>
      <Field label="Tools" hint="Multiple, summary.">
        {(id) => <Combobox id={id} multiple options={tools} defaultValue={["web", "code"]} placeholder="Choose tools" />}
      </Field>
      <Field label="Reviewers" hint="Multiple, as tags. Backspace removes.">
        {(id) => <Combobox id={id} multiple display="tags" options={people} defaultValue={["noor", "tessa"]} placeholder="Add reviewers" />}
      </Field>
    </div>
  );
}
