"use client";

import { useState } from "react";
import { Button } from "@/components/ui/some-uiux/button";
import { InviteMembersDialog, type InviteDraft, type InviteResult } from "@/components/ui/some-uiux/invite-members/invite-members";

export const title = "In a dialog";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const ROLES = [
  { value: "owner", label: "Owner" },
  { value: "member", label: "Member" },
  { value: "guest", label: "Guest" },
];

export default function InviteDialogExample() {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState<string | null>(null);

  const invite = async (list: InviteDraft[]): Promise<InviteResult> => {
    await sleep(800);
    setSent(`Invited ${list.map((d) => d.email).join(", ")}.`);
    setOpen(false);
    return { ok: true };
  };

  return (
    <div className="flex flex-col items-center gap-3 py-10">
      <Button onClick={() => setOpen(true)}>Invite people</Button>
      <p role="status" className="max-w-sm text-center text-[12.5px] text-muted-foreground wrap-anywhere">
        {sent ?? "Opens as a bottom sheet on a phone."}
      </p>
      <InviteMembersDialog open={open} onOpenChange={setOpen} roles={ROLES} defaultRole="member" onInvite={invite} link={{ url: "https://app.harborlabs.dev/join/q8re-2mtd", role: "member" }} />
    </div>
  );
}
