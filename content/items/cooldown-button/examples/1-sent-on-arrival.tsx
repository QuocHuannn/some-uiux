"use client";

import { CooldownButton } from "@/components/ui/some-uiux/cooldown-button/cooldown-button";

export const title = "Sent on arrival";

/** The invite went out when the page opened, so the first wait starts at once. */
export default function SentOnArrivalExample() {
  return (
    <div className="mx-auto grid w-full max-w-[420px] justify-items-start gap-3 px-4 py-10">
      <p className="text-[13px] text-muted-foreground">Invitation sent to ana.lima@example.com.</p>
      <CooldownButton
        cooldownKey="docs-reinvite"
        startCoolingDown
        cooldowns={[45, 90]}
        variant="primary"
        size="sm"
        onAction={() => undefined}
        messages={{ waiting: "Send again in {time}", pending: "Sending…", reason: "Invitations can take a minute to land." }}
      >
        Send again
      </CooldownButton>
    </div>
  );
}
