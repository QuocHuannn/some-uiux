"use client";

import { useState } from "react";
import { Field } from "@/components/ui/some-uiux/input";
import { PasswordField } from "@/components/ui/some-uiux/password-field";
import { PasswordStrength, passwordRules, type PasswordRule } from "@/components/ui/some-uiux/password-strength";

export const title = "Custom rules";

const rules: PasswordRule[] = [
  ...passwordRules({ minLength: 10, mixedCase: false, symbol: true, notPersonal: false }),
  { id: "trim", label: "No spaces at the start or end", test: (pw) => pw.length > 0 && pw === pw.trim() },
];

export default function CustomRulesExample() {
  const [value, setValue] = useState("");
  const [revealed, setRevealed] = useState(false);
  return (
    <div className="mx-auto flex w-full max-w-[460px] flex-col gap-4 py-4">
      <Field id="vault-pass" label="Vault passphrase">
        <PasswordField id="vault-pass" size="md" purpose="new" value={value} onChange={(e) => setValue(e.target.value)} revealed={revealed} onRevealedChange={setRevealed} />
      </Field>
      <PasswordStrength
        value={value}
        rules={rules}
        generate={{ length: 24 }}
        onGenerate={(pw) => {
          setValue(pw);
          setRevealed(true);
        }}
      />
    </div>
  );
}
