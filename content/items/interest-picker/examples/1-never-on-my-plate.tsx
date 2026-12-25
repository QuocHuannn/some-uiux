"use client";

import { useState } from "react";
import { InterestPicker, type InterestOption } from "@/components/ui/some-uiux/interest-picker/interest-picker";

export const title = "Never on my plate";
export const flush = true;

const group = (name: string, labels: string[]): InterestOption[] => labels.map((label) => ({ value: label.toLowerCase(), label, group: name }));
const FOOD = [...group("Vegetables", ["Aubergine", "Brussels sprouts", "Celery", "Fennel", "Mushrooms", "Olives"]), ...group("Fish and meat", ["Anchovies", "Lamb", "Liver", "Mussels", "Pork"]), ...group("Everything else", ["Blue cheese", "Coriander", "Peanuts", "Raisins", "Very hot chilli"])];

export default function NeverOnMyPlateExample() {
  const [note, setNote] = useState("");
  return (
    <div className="mx-auto w-full max-w-lg p-3 sm:py-8">
      <InterestPicker
        title="Anything you never want to see?"
        description="We leave these out of every weekly menu. This is about taste: tell us about allergies on the next page."
        options={FOOD}
        min={0}
        defaultValue={["liver", "coriander"]}
        continueLabel={(n) => (n ? `Leave out ${n}` : "I eat everything")}
        onValueChange={() => setNote("")}
        onContinue={(picks) => setNote(picks.length ? `This week’s menu has nothing with ${new Intl.ListFormat("en", { type: "disjunction" }).format(picks)}.` : "This week’s menu has a bit of everything.")}
      />
      <p role="status" className="mt-3 min-h-5 px-1 text-[13px] text-muted-foreground">
        {note}
      </p>
    </div>
  );
}
