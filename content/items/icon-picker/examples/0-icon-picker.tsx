"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input } from "@/components/ui/some-uiux/input";
import { DEFAULT_ICONS, IconPicker } from "@/components/ui/some-uiux/icon-picker/icon-picker";

export const title = "Icon Picker";

export default function IconPickerExample() {
  const [icon, setIcon] = useState<string | null>("rocket");
  const [name, setName] = useState("Launch checklist");
  const Chosen = DEFAULT_ICONS.find((i) => i.name === icon)?.icon;
  return (
    <div className="mx-auto grid w-full max-w-md gap-3 p-4 sm:p-5">
      <div className="grid gap-3 sm:grid-cols-[auto_minmax(0,1fr)]">
        <FormField label="Icon" hint="Search “money” or “deploy”.">
          <IconPicker value={icon} onValueChange={setIcon} persist="su-demo-icon-picker" className="w-full sm:w-48" />
        </FormField>
        <FormField label="Project name">
          <Input value={name} onChange={(e) => setName(e.target.value)} />
        </FormField>
      </div>
      <div className="flex min-w-0 items-center gap-2.5 rounded-xl border bg-card px-3 py-2.5">
        <span aria-hidden="true" className="grid size-8 flex-none place-items-center rounded-[9px] bg-muted">
          {Chosen ? <Chosen className="size-4" strokeWidth={1.75} /> : <span className="size-3 rounded-full border border-dashed border-muted-foreground/50" />}
        </span>
        <span className="min-w-0 truncate text-[13px] font-medium">{name || "Untitled project"}</span>
        <span className="ml-auto font-mono text-[11.5px] text-muted-foreground">{icon ?? "no icon"}</span>
      </div>
    </div>
  );
}
