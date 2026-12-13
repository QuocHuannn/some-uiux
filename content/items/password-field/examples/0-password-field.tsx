"use client";

import { Button } from "@/components/ui/some-uiux/button";
import { Field } from "@/components/ui/some-uiux/input";
import { PasswordField } from "@/components/ui/some-uiux/password-field";

export const title = "Password Field";

export default function PasswordFieldExample() {
  return (
    <div className="grid gap-6 pt-[17px] pb-[12px] sm:grid-cols-2 sm:gap-8">
      <form className="flex flex-col gap-3" onSubmit={(e) => e.preventDefault()}>
        <Field id="pf-current" label="Password" hint="Try harbor-lamp-42. Turn on Caps Lock to see the warning.">
          <PasswordField id="pf-current" size="md" />
        </Field>
        <Button type="submit" size="sm" className="self-start">
          Sign in
        </Button>
      </form>
      <div className="flex flex-col gap-[27px]">
        <Field id="pf-new" label="New password" hint={<>autocomplete=&quot;new-password&quot;, so password managers offer to save it.</>}>
          <PasswordField id="pf-new" purpose="new" size="md" />
        </Field>
        <Field id="pf-disabled" label="Password (disabled)">
          <PasswordField id="pf-disabled" defaultValue="harbor-lamp-" disabled />
        </Field>
      </div>
    </div>
  );
}
