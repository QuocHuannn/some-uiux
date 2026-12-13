"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Field } from "@/components/ui/some-uiux/input";
import { NumberField } from "@/components/ui/some-uiux/number-field/number-field";

export const title = "In a form";

export default function InAFormExample() {
  const [agents, setAgents] = useState<number | null>(null);
  const [budget, setBudget] = useState<number | null>(120);
  const [tried, setTried] = useState(false);
  const [sent, setSent] = useState("");

  const agentsError = tried && agents === null ? "Enter how many agents to run." : undefined;
  const budgetError = tried && budget !== null && agents !== null && budget < agents * 10 ? `Give each agent at least $10: ${agents} agents need $${agents * 10}.` : undefined;

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setTried(true);
    if (agents === null || (budget !== null && budget < agents * 10)) {
      setSent("");
      return;
    }
    setSent(new URLSearchParams([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v)])).toString());
  };

  return (
    <form onSubmit={submit} noValidate className="mx-auto flex w-full max-w-sm flex-col gap-5 p-5">
      <Field label="Parallel agents" id="nf-agents" required error={agentsError} hint="Between 1 and 12.">
        <NumberField id="nf-agents" name="agents" value={agents} onValueChange={setAgents} min={1} max={12} placeholder="1–12" />
      </Field>
      <Field label="Run budget" id="nf-run-budget" optional error={budgetError} hint="Leave empty for no limit.">
        <NumberField id="nf-run-budget" name="budget" value={budget} onValueChange={setBudget} min={0} step={10} formatOptions={{ style: "currency", currency: "USD", maximumFractionDigits: 0 }} stepper="stacked" />
      </Field>
      <div className="flex items-center gap-3">
        <Button type="submit">Start run</Button>
        <p role="status" className="min-w-0 truncate text-xs text-muted-foreground">
          {sent ? `Sent ${sent}` : ""}
        </p>
      </div>
    </form>
  );
}
