"use client";

import { useEffect, useRef, useState } from "react";
import { AiAutofillField, type AutofillStatus } from "@/components/ui/some-uiux/ai-autofill-field/ai-autofill-field";

export const title = "Single fields";
export const flush = true;

export default function SingleFieldsExample() {
  // The postcode starts as a failed read; Retry reads it again and lands a suggestion.
  const [postcode, setPostcode] = useState({ value: "", status: "error" as AutofillStatus });
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const retry = () => {
    setPostcode({ value: "", status: "filling" });
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setPostcode({ value: "3011 BK", status: "suggested" }), 900);
  };

  return (
    <form className="mx-auto grid w-full max-w-[420px] gap-4 px-4 py-10" onSubmit={(e) => e.preventDefault()}>
      <AiAutofillField label="Street" suggestedValue="Lindenstraat 42" source="Last delivery" confidence={0.93} placeholder="Street and number" />
      <AiAutofillField
        label="Postcode"
        value={postcode.value}
        status={postcode.status}
        suggestedValue="3011 BK"
        source="Shipping label"
        confidence={0.74}
        error="The label is cut off at the postcode."
        placeholder="1234 AB"
        onValueChange={(value, status) => setPostcode({ value, status })}
        onRetry={retry}
      />
      <AiAutofillField label="Country" defaultValue="Netherlands" placeholder="Country" />
      <AiAutofillField label="Delivery note" suggestedValue="Leave with the neighbour at number 40 if nobody answers the door" source="Customer email" placeholder="Optional" />
    </form>
  );
}
