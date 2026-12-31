"use client";

import { useState } from "react";
import { AlignSearch, type AlignSearchOption } from "@/components/ui/some-uiux/align-search/align-search";

export const title = "Add what is missing";
export const flush = true;

const START = ["Crème fraîche", "Fresh thyme", "Smoked paprika", "Sweet paprika", "Rapeseed oil", "Grapefruit", "Jalapeño", "Piment d’Espelette", "Peppercorns", "Apple vinegar"];

export default function AddWhatIsMissingExample() {
  const [options, setOptions] = useState<AlignSearchOption[]>(() => START.map((label) => ({ id: label, label })));
  const [chosen, setChosen] = useState<string | null>("Smoked paprika");
  return (
    <div className="mx-auto flex min-h-[400px] w-full max-w-md flex-col gap-3 px-3 py-8">
      <AlignSearch
        label="Ingredient"
        options={options}
        defaultQuery="pap"
        value={chosen}
        onValueChange={setChosen}
        onCreate={(label) => {
          setOptions((all) => [...all, { id: label, label, detail: "New" }]);
          setChosen(label);
        }}
      />
      <p role="status" className="px-1 text-[13px] text-muted-foreground">
        {chosen ? (
          <>
            On the list: <span className="font-medium text-foreground">{chosen}</span>
          </>
        ) : (
          "Nothing picked yet."
        )}
      </p>
    </div>
  );
}
