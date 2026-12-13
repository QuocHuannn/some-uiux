"use client";

import { useState } from "react";
import { Editable } from "@/components/ui/some-uiux/editable/editable";

export const title = "Editable";

const budgetError = (v: string) => (/^\d+(\.\d{1,2})?$/.test(v) ? (Number(v) > 500 ? "Keep it at $500 or less" : null) : "Use a number, e.g. 25 or 12.50");

export default function EditableExample() {
  const [name, setName] = useState("Quarterly research agent");
  const [saved, setSaved] = useState<string | null>(null);

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-5 px-[18px] pt-[17px] pb-5">
      <div className="flex flex-col gap-1">
        <Editable
          label="Agent name"
          value={name}
          onValueChange={(v) => {
            setName(v);
            setSaved(v);
          }}
          required
          maxLength={60}
          size="xl"
        />
        <Editable
          label="Description"
          defaultValue="Reads the week's filings and drafts a two-page summary for the finance team."
          placeholder="Add a description"
          multiline
          className="text-muted-foreground"
        />
      </div>

      <dl className="grid grid-cols-[max-content_minmax(0,1fr)] items-baseline gap-x-6 gap-y-2.5 border-t pt-4 text-[13px]">
        <dt className="text-muted-foreground">Budget per run</dt>
        <dd className="min-w-0">
          <Editable label="Budget per run" defaultValue="25" validate={budgetError} renderValue={(v) => `$${v}`} />
        </dd>
        <dt className="text-muted-foreground">Owner</dt>
        <dd className="min-w-0">
          <Editable label="Owner" defaultValue="" placeholder="Add an owner" />
        </dd>
        <dt className="text-muted-foreground">Schedule</dt>
        <dd className="min-w-0">
          <Editable label="Schedule" defaultValue="Mondays at 08:00" activation="dblclick" />
        </dd>
        <dt className="text-muted-foreground">Workspace</dt>
        <dd className="min-w-0">
          <Editable label="Workspace" defaultValue="Finance" readOnly />
        </dd>
      </dl>

      <p aria-live="polite" className="text-[12px] text-muted-foreground">
        {saved ? `Saved “${saved}”.` : "Click a value to edit it. Enter saves, Escape restores. Schedule opens on a double click."}
      </p>
    </div>
  );
}
