"use client";

import { useRef, useState } from "react";
import { SetupWizard, type WizardStep } from "@/components/ui/some-uiux/blocks/setup/setup-wizard";
import { Field, Input } from "@/components/ui/some-uiux/input";

export const title = "Fields that keep their own value";

export default function SetupWizardKeepExample() {
  // The inputs hold their own text (defaultValue, no state): keepMounted keeps it when a step folds.
  const contact = useRef<HTMLInputElement>(null);
  const street = useRef<HTMLInputElement>(null);
  const floor = useRef<HTMLInputElement>(null);
  const [answers, setAnswers] = useState({ contact: "", address: "" });

  const steps: WizardStep[] = [
    {
      id: "contact",
      title: "Who receives it",
      summary: answers.contact || undefined,
      validate: () => {
        const v = contact.current?.value.trim() ?? "";
        setAnswers((a) => ({ ...a, contact: v }));
        return v ? null : "Write a name for the driver to ask for.";
      },
      children: (
        <Field label="Name" id="wzk-name">
          <Input id="wzk-name" ref={contact} defaultValue="Thu Ha" autoComplete="name" />
        </Field>
      ),
    },
    {
      id: "address",
      title: "Where it goes",
      summary: answers.address || undefined,
      validate: () => {
        const v = street.current?.value.trim() ?? "";
        const at = floor.current?.value.trim();
        setAnswers((a) => ({ ...a, address: v && at ? `${v}, ${at}` : v }));
        return v ? null : "Write a street and a number.";
      },
      children: (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Street" id="wzk-street">
            <Input id="wzk-street" ref={street} defaultValue="48 Le Loi" autoComplete="street-address" />
          </Field>
          <Field label="Floor or door" id="wzk-floor">
            <Input id="wzk-floor" ref={floor} placeholder="Second floor" />
          </Field>
        </div>
      ),
    },
    {
      id: "when",
      title: "When it comes",
      children: <p className="text-[13.5px] text-muted-foreground">Tomorrow between 9:00 and 11:00. The driver calls ten minutes before.</p>,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-xl">
      <SetupWizard
        layout="inline"
        keepMounted
        aria-label="Delivery"
        steps={steps}
        finishLabel="Book the delivery"
        success={{ title: "Your delivery is booked", description: "You can still change the address until 18:00 today." }}
      />
    </div>
  );
}
