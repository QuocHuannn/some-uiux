"use client";

import { useState } from "react";
import { FilterChips, type FilterField, type FilterValue } from "@/components/ui/some-uiux/filter-chips";

export const title = "Filters";

const Person = ({ initials, bg }: { initials: string; bg: string }) => (
  <span className={`grid size-5 place-items-center rounded-full text-[9px] font-semibold text-white ${bg}`}>{initials}</span>
);

const FIELDS: FilterField[] = [
  {
    id: "status",
    label: "Status",
    options: [
      { value: "backlog", label: "Backlog" },
      { value: "in-progress", label: "In progress" },
      { value: "done", label: "Done" },
    ],
  },
  {
    id: "assignee",
    label: "Assignee",
    plural: "people",
    options: [
      { value: "mira", label: "Mira Chen", avatar: <Person initials="MC" bg="bg-violet-700" /> },
      { value: "jonas", label: "Jonas Weber", avatar: <Person initials="JW" bg="bg-orange-700" /> },
      { value: "sam", label: "Sam Okoye", avatar: <Person initials="SO" bg="bg-teal-700" /> },
    ],
  },
  {
    id: "priority",
    label: "Priority",
    options: [
      { value: "urgent", label: "Urgent" },
      { value: "high", label: "High" },
      { value: "low", label: "Low" },
    ],
  },
  {
    id: "label",
    label: "Label",
    options: [
      { value: "bug", label: "Bug" },
      { value: "feature", label: "Feature" },
    ],
  },
];

export default function FiltersExample() {
  const [value, setValue] = useState<FilterValue>({ status: ["in-progress"], assignee: ["mira", "jonas"] });
  const query = Object.entries(value).map(([k, v]) => `${k}=${v.join(",")}`).join("&");
  return (
    <div className="grid w-full gap-3">
      <FilterChips fields={FIELDS} value={value} onChange={setValue} collapsed={false} />
      <p className="text-[13px] text-muted-foreground">
        URL <span className="font-mono text-foreground">?{query}</span>
      </p>
      <pre className="overflow-x-auto rounded-lg border bg-muted/40 p-3 font-mono text-[12px] leading-[1.55] text-foreground">{JSON.stringify(value, null, 2)}</pre>
    </div>
  );
}
