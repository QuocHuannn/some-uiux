"use client";

import { useState } from "react";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { TransferList, type TransferItem } from "@/components/ui/some-uiux/transfer-list/transfer-list";

export const title = "Transfer List";

const PEOPLE: TransferItem[] = [
  { id: "ines", label: "Inês Carvalho", description: "Platform · Lisbon" },
  { id: "tomas", label: "Tomás Varga", description: "Platform · Budapest" },
  { id: "aiko", label: "Aiko Tanabe", description: "Mobile · Osaka" },
  { id: "dara", label: "Dara Okonjo", description: "Data · Lagos" },
  { id: "felix", label: "Félix Moreau", description: "Security · Lyon" },
  { id: "priya", label: "Priya Raman", description: "Data · Pune" },
  { id: "wren", label: "Wren Calloway", description: "Support · Halifax", disabled: true },
  { id: "noa", label: "Noa Ben-Ami", description: "Mobile · Haifa" },
  { id: "jonas", label: "Jonas Lindqvist", description: "Platform · Umeå" },
  { id: "mei", label: "Mei Ling Goh", description: "Design · Singapore" },
];

export default function TransferListExample() {
  const [chosen, setChosen] = useState(["felix", "ines"]);
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-3 p-4 sm:p-5">
      <FormField label="Who can deploy to production" hint="Wren is on leave and can't be added. Double-click or press Enter to move a row.">
        <TransferList items={PEOPLE} value={chosen} onValueChange={setChosen} titles={["Team", "Can deploy"]} name="deployers" />
      </FormField>
      <p className="text-[12px] text-muted-foreground [overflow-wrap:anywhere]">
        Value: <code className="font-mono text-foreground">{JSON.stringify(chosen)}</code>
      </p>
    </div>
  );
}
