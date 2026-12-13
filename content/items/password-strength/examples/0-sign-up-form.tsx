"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { PasswordField } from "@/components/ui/some-uiux/password-field";
import { PasswordStrength } from "@/components/ui/some-uiux/password-strength";

export const title = "Sign-up form";

export default function SignUpFormExample() {
  const [name, setName] = useState("Maya Okafor");
  const [email, setEmail] = useState("maya@harborlabs.dev");
  const [password, setPassword] = useState("Tidal-Orbit-57k");
  const [revealed, setRevealed] = useState(false);

  return (
    <form className="mx-auto flex w-full max-w-[460px] flex-col gap-4 py-4" onSubmit={(e) => e.preventDefault()}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="ps-name" label="Name">
          <Input id="ps-name" size="md" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <Field id="ps-email" label="Email">
          <Input id="ps-email" size="md" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
      </div>
      <Field id="ps-password" label="Password" required>
        <PasswordField
          id="ps-password"
          size="md"
          purpose="new"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          revealed={revealed}
          onRevealedChange={setRevealed}
        />
      </Field>
      <PasswordStrength
        value={password}
        userInputs={[name, email]}
        onGenerate={(pw) => {
          setPassword(pw);
          setRevealed(true);
        }}
      />
      <Button type="submit" size="sm" className="self-start">
        Create account
      </Button>
    </form>
  );
}
