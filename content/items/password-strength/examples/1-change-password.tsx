"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Field } from "@/components/ui/some-uiux/input";
import { PasswordField } from "@/components/ui/some-uiux/password-field";
import { PasswordStrength, scorePassword } from "@/components/ui/some-uiux/password-strength";

export const title = "Change password";

export default function ChangePasswordExample() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const mismatch = confirm.length > 0 && confirm !== next;
  const ready = current.length > 0 && next.length > 0 && confirm === next && scorePassword(next).score >= 3;

  return (
    <form className="mx-auto flex w-full max-w-[380px] flex-col gap-4 py-4" onSubmit={(e) => e.preventDefault()}>
      <Field id="cp-current" label="Current password">
        <PasswordField id="cp-current" size="md" value={current} onChange={(e) => setCurrent(e.target.value)} />
      </Field>
      <Field id="cp-new" label="New password">
        <PasswordField id="cp-new" size="md" purpose="new" value={next} onChange={(e) => setNext(e.target.value)} />
      </Field>
      <PasswordStrength value={next} segments={5} checklist={false} />
      <Field id="cp-confirm" label="Confirm new password" error={mismatch ? "The passwords do not match." : undefined}>
        <PasswordField id="cp-confirm" size="md" purpose="new" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
      </Field>
      <Button type="submit" size="sm" className="self-start" disabled={!ready}>
        Change password
      </Button>
    </form>
  );
}
