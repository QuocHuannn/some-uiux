"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { FieldTrace, type FieldTraceSide } from "@/components/ui/some-uiux/field-trace/field-trace";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { Input, Textarea } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Field Trace";
export const flush = true;

const SIDES = [
  { value: "alternate", label: "Alternate" },
  { value: "start", label: "Start" },
  { value: "end", label: "End" },
];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

type Draft = { owner: string; email: string; item: string; fault: string };
const EMPTY: Draft = { owner: "", email: "", item: "Desk lamp", fault: "" };
const ORDER = ["owner", "email", "item", "fault"] as const;

/** What is still wrong with the draft, field by field. Our own repair-café form. */
function problems(d: Draft): Partial<Record<keyof Draft, string>> {
  return {
    ...(d.owner.trim() ? {} : { owner: "Add the name we call out at the bench." }),
    ...(EMAIL.test(d.email.trim()) ? {} : { email: d.email.trim() ? "That address is missing part of the domain." : "We send the slot time here." }),
    ...(d.item.trim() ? {} : { item: "Say what you are bringing." }),
    ...(d.fault.trim().length >= 12 ? {} : { fault: "A sentence helps the fixer bring the right parts (12 characters or more)." }),
  };
}

export default function FieldTraceExample() {
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState<string | null>(null);
  const [side, setSide] = useState("alternate");
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLHeadingElement>(null);
  const heading = useId();

  const errors = tried ? problems(draft) : {};
  const targets = ORDER.filter((k) => errors[k]);
  const set = (k: keyof Draft) => (v: string) => setDraft((d) => ({ ...d, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const found = problems(draft);
    const first = ORDER.find((k) => found[k]);
    setTried(true);
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setSent(draft.owner.trim());
    // The form (and the focused button) is replaced by the confirmation: focus moves to its heading.
    requestAnimationFrame(() => done.current?.focus());
  };

  const again = () => {
    setDraft(EMPTY);
    setTried(false);
    setSent(null);
    requestAnimationFrame(() => form.current?.querySelector<HTMLElement>('[name="owner"]')?.focus());
  };

  return (
    <div className="mx-auto grid w-full max-w-[460px] gap-3 px-4 py-10">
      <div className="rounded-xl border border-border bg-card py-5 shadow-[0_1px_2px_rgb(0_0_0/0.04)]">
        {sent === null ? (
          <FieldTrace targets={targets} side={side as FieldTraceSide}>
            <form ref={form} noValidate onSubmit={submit} aria-labelledby={heading} className="grid gap-3">
              <div>
                <h3 id={heading} className="text-[15px] font-semibold tracking-tight">
                  Repair café, Saturday
                </h3>
                <p className="mt-0.5 text-[13px] text-muted-foreground">Book a bench slot. A volunteer fixer looks at it with you.</p>
              </div>
              <FormField label="Your name" required error={errors.owner}>
                {(control) => (
                  <div data-trace-target="owner">
                    <Input {...control} name="owner" autoComplete="name" value={draft.owner} onChange={(e) => set("owner")(e.target.value)} />
                  </div>
                )}
              </FormField>
              <FormField label="Email" required error={errors.email}>
                {(control) => (
                  <div data-trace-target="email">
                    <Input {...control} name="email" type="email" autoComplete="email" inputMode="email" value={draft.email} onChange={(e) => set("email")(e.target.value)} />
                  </div>
                )}
              </FormField>
              <FormField label="What are you bringing?" required error={errors.item}>
                {(control) => (
                  <div data-trace-target="item">
                    <Input {...control} name="item" value={draft.item} onChange={(e) => set("item")(e.target.value)} />
                  </div>
                )}
              </FormField>
              <FormField label="What is wrong with it?" required error={errors.fault}>
                {(control) => (
                  <div data-trace-target="fault">
                    <Textarea {...control} name="fault" rows={2} placeholder="It flickers, then goes dark after a minute." value={draft.fault} onChange={(e) => set("fault")(e.target.value)} />
                  </div>
                )}
              </FormField>
              <Button type="submit" data-trace-origin="" className="mt-1 w-full">
                Book a bench slot
              </Button>
              <p role="status" className="text-center text-[12px] text-muted-foreground empty:hidden">
                {targets.length ? `${targets.length} ${targets.length === 1 ? "field needs" : "fields need"} a look before booking.` : ""}
              </p>
            </form>
          </FieldTrace>
        ) : (
          <div className="grid gap-3 px-6 py-2">
            <h3 ref={done} tabIndex={-1} className="text-[15px] font-semibold tracking-tight outline-none">
              Booked, {sent}
            </h3>
            <p className="text-[13px] text-muted-foreground">Bench 3 is yours at 10:40. Bring the charger or cable if it has one.</p>
            <Button variant="secondary" onClick={again} className="justify-self-start">
              Book another item
            </Button>
          </div>
        )}
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Side">
            <SegmentedControl aria-label="Side" size="sm" options={SIDES} value={side} onValueChange={setSide} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
