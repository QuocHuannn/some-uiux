"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";
import { Select } from "@/components/ui/some-uiux/select";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { Textarea } from "@/components/ui/some-uiux/textarea";
import { FormField } from "@/components/ui/some-uiux/form-field/form-field";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Form Field";

const TAKEN = ["admin", "support", "agent", "help"];
const ROLES = [
  { value: "build", label: "I build agents" },
  { value: "run", label: "I run agents for my team" },
  { value: "explore", label: "Just exploring" },
];
const STATES = [
  { value: "default", label: "Default" },
  { value: "disabled", label: "Disabled" },
];

export default function FormFieldExample() {
  const [state, setState] = useState("default");
  const [handle, setHandle] = useState("");
  const [email, setEmail] = useState("");
  const [emailLeft, setEmailLeft] = useState(false);
  const [role, setRole] = useState("");
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState(false);
  const disabled = state === "disabled";

  const h = handle.trim().toLowerCase();
  const handleError = !h ? (tried ? "Pick a handle." : undefined) : !/^[a-z0-9_]+$/.test(h) ? "Use letters, digits and underscores only." : TAKEN.includes(h) ? `@${h} is taken.` : undefined;
  const handleOk = h && !handleError && h.length >= 3 ? `@${h} is available.` : undefined;
  const emailError = (emailLeft || tried) && !/^\S+@\S+\.\S+$/.test(email) ? (email ? "That address is missing something." : "Enter your work email.") : undefined;
  const roleError = tried && !role ? "Choose the closest one." : undefined;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    setSent(!handleError && !!h && !emailError && /^\S+@\S+\.\S+$/.test(email) && !!role);
  };

  return (
    <>
      <form noValidate onSubmit={submit} className="mx-auto grid w-full max-w-sm gap-2 p-5">
        <FormField label="Handle" required maxLength={24} hint="Shown on runs you share." error={handleError} success={handleOk} disabled={disabled}>
          <Input prefix="@" value={handle} onChange={(e) => setHandle(e.target.value)} autoComplete="username" placeholder="ada_l" />
        </FormField>
        <FormField label="Work email" required error={emailError} hint="We send the invite here." disabled={disabled}>
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={() => setEmailLeft(true)} autoComplete="email" placeholder="ada@company.com" />
        </FormField>
        <FormField label="What brings you here" required hint="We suggest your first templates from it." error={roleError} disabled={disabled}>
          <Select options={ROLES} placeholder="Choose one" value={role} onChange={(e) => setRole(e.target.value)} />
        </FormField>
        <FormField label="About you" optional maxLength={160} hint="A line your teammates see next to your name." disabled={disabled}>
          <Textarea autosize minRows={2} maxRows={5} placeholder="Ops lead, likes tidy dashboards." />
        </FormField>
        <div className="flex items-center gap-3 pt-1">
          <Button type="submit" disabled={disabled}>
            Create account
          </Button>
          <p role="status" className="text-[12px] text-muted-foreground">
            {sent ? "All set. Check your inbox." : ""}
          </p>
        </div>
      </form>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={setState} options={STATES} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
