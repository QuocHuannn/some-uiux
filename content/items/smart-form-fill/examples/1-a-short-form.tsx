"use client";

import { SmartFormFill, type SmartFormFillField, type SmartFormFillResult } from "@/components/ui/some-uiux/smart-form-fill/smart-form-fill";

// A three-field sign-up read with a few regular expressions.
export const title = "A short form, no examples";

const FIELDS: SmartFormFillField[] = [
  { id: "name", label: "Name", autoComplete: "name", required: true },
  { id: "email", label: "Email", kind: "email", autoComplete: "email", required: true },
  { id: "seats", label: "Seats", placeholder: "How many" },
];

/** A few patterns, no model: good enough to show the flow with your own text. Nothing is sent. */
async function readRsvp(text: string, { signal }: { signal: AbortSignal }): Promise<SmartFormFillResult> {
  await new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, 500);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });
  const email = text.match(/[^\s@,;<>]+@[^\s@,;<>]+\.[a-z]{2,}/i)?.[0];
  const seats = text.match(/\b(\d{1,2})\s+(?:seats?|people|of us|guests?)\b/i);
  const name = text.match(/(?:I'm|I am|name is|from)\s+([A-Z][a-z]+(?:\s+[A-Z][a-z'-]+)?)/);
  return {
    name: name ? { value: name[1], confidence: 0.7, source: name[1], note: "Picked from how they introduced themselves." } : undefined,
    email: email ? { value: email, confidence: 0.95, source: email } : undefined,
    seats: seats ? { value: seats[1], confidence: 0.88, source: seats[0] } : undefined,
  };
}

export default function ShortFormExample() {
  return (
    <SmartFormFill
      className="mx-auto max-w-[560px]"
      title="Workshop sign-up"
      description="Paste a reply to the invitation."
      submitLabel="Add to list"
      fields={FIELDS}
      extract={readRsvp}
      model={{ name: "Pattern reader" }}
    />
  );
}
