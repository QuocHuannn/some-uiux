"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { FieldStatusIcon, FormField, useInlineValidation } from "@/components/ui/some-uiux/form-field/form-field";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Validate as you type";

const PAUSES = [
  { value: "250", label: "250ms" },
  { value: "400", label: "400ms" },
  { value: "800", label: "800ms" },
];

const BOOKED = ["pottery", "kiln", "glaze"];

const checkEmail = (v: string) => {
  const s = v.trim();
  if (!s) return "Add an email so we can send the ticket.";
  if (!s.includes("@")) return "An email needs an @ before the domain.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) return "The domain looks unfinished, like name@studio.org.";
  return null;
};

const checkTable = (v: string) => {
  const s = v.trim().toLowerCase();
  if (!s) return "Name your table so friends can find it.";
  if (s.length < 3) return "Use at least 3 characters.";
  if (!/^[a-z0-9-]+$/.test(s)) return "Letters, digits and dashes only.";
  if (BOOKED.includes(s)) return `“${s}” is already booked this evening.`;
  return null;
};

export default function ValidateAsYouTypeExample() {
  const [pause, setPause] = useState("400");
  const [email, setEmail] = useState("");
  const [table, setTable] = useState("");
  const [sent, setSent] = useState("");
  const emailRef = useRef<HTMLInputElement>(null);
  const tableRef = useRef<HTMLInputElement>(null);
  const debounce = Number(pause);

  const emailCheck = useInlineValidation({ value: email, validate: checkEmail, debounce });
  const tableCheck = useInlineValidation({ value: table, validate: checkTable, debounce, validMessage: (v) => `“${v.trim().toLowerCase()}” is free for Thursday.` });

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const emailOk = emailCheck.check();
    const tableOk = tableCheck.check();
    if (!emailOk) emailRef.current?.focus();
    else if (!tableOk) tableRef.current?.focus();
    setSent(emailOk && tableOk ? `Booked “${table.trim().toLowerCase()}”. The ticket is on its way to ${email.trim()}.` : "");
  };

  const startOver = () => {
    setEmail("");
    setTable("");
    setSent("");
    emailCheck.reset();
    tableCheck.reset();
    emailRef.current?.focus();
  };

  return (
    <>
      <form noValidate onSubmit={submit} className="mx-auto grid w-full max-w-sm gap-2 p-5">
        <p className="mb-2 text-[12.5px] leading-relaxed text-muted-foreground">Thursday evening wheel class. Nothing is flagged while you type into a fresh field; a fix clears the moment you make it.</p>
        <FormField label="Email" required hint="Your ticket and the studio address go here." {...emailCheck.field}>
          <Input ref={emailRef} type="email" autoComplete="email" placeholder="you@studio.org" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={emailCheck.onBlur} suffix={<FieldStatusIcon status={emailCheck.status} />} />
        </FormField>
        <FormField label="Table name" required hint="Friends join with this name." {...tableCheck.field}>
          <Input ref={tableRef} autoComplete="off" spellCheck={false} placeholder="wheel-four" value={table} onChange={(e) => setTable(e.target.value)} onBlur={tableCheck.onBlur} suffix={<FieldStatusIcon status={tableCheck.status} />} />
        </FormField>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Button type="submit">Book a seat</Button>
          {sent && (
            <Button type="button" variant="ghost" onClick={startOver}>
              Start over
            </Button>
          )}
        </div>
        <p role="status" className="min-h-[18px] text-[12px] leading-[18px] text-muted-foreground">
          {sent}
        </p>
      </form>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Error waits">
            <SegmentedControl aria-label="Error waits" size="sm" value={pause} onValueChange={setPause} options={PAUSES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
