"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { EmailInput } from "@/components/ui/some-uiux/email-input/email-input";

export const title = "Email Input";
export const flush = true;

export default function EmailInputExample() {
  const [email, setEmail] = useState("jonah.reyes@gmial.con");
  const [sentTo, setSentTo] = useState("");

  // The field never blocks the form: a warning is advice, the person decides.
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setSentTo(email);
  };

  return (
    <form onSubmit={submit} className="mx-auto grid w-full max-w-[400px] gap-4 px-4 py-10">
      <div className="grid gap-1">
        <h3 className="text-[15px] font-semibold tracking-tight">Start your free trial</h3>
        <p className="text-[13px] text-muted-foreground">We’ll email you a link to finish setting up.</p>
      </div>
      <Field label="Full name" id="trial-name">
        <Input id="trial-name" autoComplete="name" defaultValue="Jonah Reyes" />
      </Field>
      <EmailInput
        label="Work email"
        hint="Try a typo like sam@outlok.com, or type sam@ou to pick a domain."
        value={email}
        onValueChange={(next) => {
          setEmail(next);
          setSentTo("");
        }}
      />
      <Button type="submit" disabled={!email.includes("@")}>
        Send setup link
      </Button>
      <p role="status" className="min-h-5 text-[12.5px] text-muted-foreground [overflow-wrap:anywhere]">
        {sentTo && (
          <>
            Link sent to <span className="font-medium text-foreground">{sentTo}</span>.
          </>
        )}
      </p>
    </form>
  );
}
