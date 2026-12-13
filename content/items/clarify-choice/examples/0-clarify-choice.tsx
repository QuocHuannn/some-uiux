"use client";

import { useState } from "react";
import { ClarifyChoice, type ClarifyOption } from "@/components/ui/some-uiux/clarify-choice/clarify-choice";

export const title = "Clarify Choice";
export const flush = true;

const Mark = ({ letter, className }: { letter: string; className: string }) => (
  <span aria-hidden="true" className={`flex size-5 items-center justify-center rounded-[5px] text-[10.5px] font-semibold text-white ${className}`}>
    {letter}
  </span>
);

const OPTIONS: ClarifyOption[] = [
  { id: "harbor-logistics", label: "Harborview Freight", detail: "Rotterdam, Netherlands · Femke de Waal", meta: "$94,200 ARR", icon: <Mark letter="H" className="bg-indigo-600" /> },
  { id: "harbor-clinic", label: "Harborview Clinic", detail: "Bristol, UK · Omar Haddad", meta: "$12,900 ARR", icon: <Mark letter="H" className="bg-teal-700" /> },
];

export default function ClarifyChoiceExample() {
  const [value, setValue] = useState<string | null>(null);
  const [answer, setAnswer] = useState<string | null>(null);
  return (
    <div className="flex justify-center px-4 py-10">
      <div className="w-full max-w-[640px]">
        <ClarifyChoice
          question={'Two customers are called "Harborview". Which one is this call with?'}
          options={OPTIONS}
          value={value}
          onChoose={(id) => {
            setValue(id);
            setAnswer(null);
          }}
          onChange={() => setValue(null)}
          other={{ placeholder: "Name the customer", onSubmit: (text) => setAnswer(text) }}
        />
        <p role="status" className="mt-2 min-h-5 px-1 text-[12.5px] text-muted-foreground">
          {answer ? `Looking up "${answer}" instead.` : null}
        </p>
      </div>
    </div>
  );
}
