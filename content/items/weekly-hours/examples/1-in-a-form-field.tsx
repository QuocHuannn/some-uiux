"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { WeeklyHours, rangeProblems, type WeeklyHoursRange } from "@/components/ui/some-uiux/weekly-hours/weekly-hours";

export const title = "In a form field";

/** A support desk's staffed hours, restored from a draft with a mistake on Wednesday and a late shift that runs into Thursday. */
const DRAFT: WeeklyHoursRange[] = [
  { day: "mon", start: "08:00", end: "16:00" },
  { day: "tue", start: "08:00", end: "16:00" },
  { day: "wed", start: "08:00", end: "13:00" },
  { day: "wed", start: "12:00", end: "18:00" },
  { day: "wed", start: "22:00", end: "06:00" },
  { day: "thu", start: "05:00", end: "12:00" },
  { day: "fri", start: "08:00", end: "14:00" },
];

export default function InAFormFieldExample() {
  const [hours, setHours] = useState(DRAFT);
  const problems = rangeProblems(hours).size;
  return (
    <div className="mx-auto grid w-full max-w-[680px] px-4 py-10">
      <FormField label="Staffed hours" hint="Customers see these on the help page." error={problems ? `Fix ${problems} ${problems === 1 ? "range" : "ranges"} before saving.` : undefined} required>
        {(control) => <WeeklyHours {...control} value={hours} onValueChange={setHours} weekdays={["mon", "tue", "wed", "thu", "fri"]} />}
      </FormField>
    </div>
  );
}
