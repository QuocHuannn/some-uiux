"use client";

import { FormBuilder, type FormSchema } from "@/components/ui/some-uiux/form-builder/form-builder";

export const title = "Form Builder";
export const flush = true;

const HARVEST: FormSchema = {
  title: "Come and pick apples",
  description: "Two days in the orchard, 9 and 10 October. Tell us when you can come and what you eat.",
  submitLabel: "Count me in",
  questions: [
    { id: "name", kind: "text", title: "What is your name?", required: true },
    { id: "email", kind: "email", title: "Where can we write to you?", hint: "Only about this weekend.", required: true },
    {
      id: "days",
      kind: "many",
      title: "Which days can you come?",
      required: true,
      options: [
        { id: "sat", label: "Saturday" },
        { id: "sun", label: "Sunday" },
      ],
    },
    {
      id: "stay",
      kind: "one",
      title: "Do you want to stay the night?",
      showIf: { question: "days", op: "is", value: "sat" },
      options: [
        { id: "barn", label: "Yes, in the barn" },
        { id: "tent", label: "Yes, in my own tent" },
        { id: "no", label: "No, I go home" },
      ],
    },
    { id: "bag", kind: "yesno", title: "Do you have a sleeping bag?", showIf: { question: "stay", op: "is", value: "barn" } },
    { id: "people", kind: "number", title: "How many of you are there?", min: 1, max: 8, required: true },
    { id: "ladder", kind: "rating", title: "How do you feel about ladders?", hint: "One star keeps you on the ground." },
    { id: "food", kind: "long", title: "Anything you cannot eat?" },
  ],
};

export default function FormBuilderExample() {
  return (
    <div className="mx-auto w-full max-w-[1120px] p-3 sm:p-6">
      <FormBuilder label="Orchard weekend form" defaultValue={HARVEST} onTry={() => new Promise((done) => setTimeout(done, 500))} />
    </div>
  );
}
