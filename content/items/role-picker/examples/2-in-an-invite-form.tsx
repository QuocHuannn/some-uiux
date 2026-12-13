"use client";

import { useId, useState } from "react";
import { RolePicker } from "@/components/ui/some-uiux/role-picker";
import { Input } from "@/components/ui/some-uiux/input";
import { Button } from "@/components/ui/some-uiux/button";
import { CATALOG, demoRoles } from "./_roles";

export const title = "In an invite form";

const ROLES = demoRoles(false);

export default function InAnInviteFormExample() {
  const id = useId();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<string | null>("member");
  const [sent, setSent] = useState<string | null>(null);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSent(`Invite sent to ${email} as ${ROLES.find((r) => r.id === role)?.name ?? "Member"}.`);
        setEmail("");
      }}
      className="grid max-w-[360px] gap-4"
    >
      <div className="grid gap-1.5">
        <label htmlFor={`${id}-email`} className="text-[13px] font-medium">
          Email
        </label>
        <Input id={`${id}-email`} type="email" required placeholder="name@company.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div className="grid gap-1.5">
        <span aria-hidden className="text-[13px] font-medium">
          Role
        </span>
        <RolePicker roles={ROLES} catalog={CATALOG} value={role} onValueChange={setRole} aria-label="Role for the invited person" />
      </div>
      <div className="flex items-center gap-3">
        <Button type="submit" size="sm">
          Send invite
        </Button>
        <p role="status" className="text-[12.5px] text-muted-foreground">
          {sent}
        </p>
      </div>
    </form>
  );
}
