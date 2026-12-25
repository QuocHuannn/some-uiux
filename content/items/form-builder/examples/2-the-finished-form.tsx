"use client";

import { FormView, type FormSchema } from "@/components/ui/some-uiux/form-builder/form-builder";

export const title = "The finished form";
export const flush = true;

const REPAIR: FormSchema = {
  title: "Book the bike workshop",
  submitLabel: "Send to the workshop",
  questions: [
    { id: "day", kind: "date", title: "Which day suits you?", hint: "Tuesday to Saturday, from nine.", required: true },
    { id: "what", kind: "list", title: "What does it need?", required: true, options: [{ id: "service", label: "A full service" }, { id: "brakes", label: "New brakes" }, { id: "other", label: "Something else" }] },
    { id: "tell", kind: "long", title: "Tell us what is wrong", showIf: { question: "what", op: "is", value: "other" }, required: true },
    { id: "loan", kind: "yesno", title: "Do you need a bike in the meantime?" },
    { id: "height", kind: "number", title: "How tall are you, in centimetres?", showIf: { question: "loan", op: "is", value: "yes" }, min: 120, max: 220, required: true },
  ],
};

export default function FinishedFormExample() {
  return (
    <div className="mx-auto w-full max-w-lg p-3 sm:p-6">
      <FormView form={REPAIR} className="rounded-2xl border border-border bg-card p-6 text-card-foreground shadow-xs" />
    </div>
  );
}
