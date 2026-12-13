"use client";

import { useId, useState, type SubmitEvent } from "react";
import { CausticsBackground } from "@/components/ui/some-uiux/caustics-background/caustics-background";
import { Button } from "@/components/ui/some-uiux/button";
import { Input } from "@/components/ui/some-uiux/input";

export const title = "Waitlist band";
export const flush = true;

export default function CausticsWaitlistBand() {
  const id = useId();
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "error" | "done">("idle");

  const submit = (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setState(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? "done" : "error");
  };

  return (
    <CausticsBackground density="low" speed={0.7} className="w-full">
      <div className="grid min-h-[22rem] place-items-center px-5 py-14">
        <div data-shadow="box" className="w-full max-w-[440px] rounded-2xl border border-border bg-card/90 p-6 shadow-sm backdrop-blur-sm">
          <h3 className="text-[20px] leading-tight font-semibold tracking-[-0.02em]">Join the batch-eval beta</h3>
          <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">Run a thousand evals overnight at half the price. We open twenty seats a week.</p>
          <form onSubmit={submit} noValidate className="mt-4 flex flex-col gap-2 sm:flex-row">
            <label htmlFor={`${id}-email`} className="sr-only">
              Work email
            </label>
            <Input
              id={`${id}-email`}
              type="email"
              autoComplete="email"
              placeholder="you@company.dev"
              value={email}
              aria-invalid={state === "error"}
              aria-describedby={`${id}-status`}
              onChange={(e) => {
                setEmail(e.target.value);
                if (state !== "idle") setState("idle");
              }}
              className="min-w-0 sm:flex-1"
            />
            <Button type="submit">Request a seat</Button>
          </form>
          <p id={`${id}-status`} aria-live="polite" className={state === "error" ? "mt-2 min-h-5 text-[13px] text-destructive" : "mt-2 min-h-5 text-[13px] text-muted-foreground"}>
            {state === "done" ? "You're on the list. We'll write when your seat opens." : state === "error" ? "Enter an email address like name@company.dev." : "No spam: one email when your seat opens."}
          </p>
        </div>
      </div>
    </CausticsBackground>
  );
}
