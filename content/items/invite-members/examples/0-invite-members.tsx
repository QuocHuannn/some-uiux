"use client";

import { useState } from "react";
import { InviteMembers, type InviteDraft, type InviteLink, type InviteResult, type PendingInvite } from "@/components/ui/some-uiux/invite-members/invite-members";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Invite people";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const NOW = "2026-12-12T09:00:00Z";
const ROLES = [
  { value: "admin", label: "Admin", description: "manages members, billing and every agent" },
  { value: "builder", label: "Builder", description: "creates and edits agents, prompts and evals" },
  { value: "viewer", label: "Viewer", description: "reads runs and traces, changes nothing" },
];
const PENDING: PendingInvite[] = [
  { id: "inv_1", email: "theo.lindqvist@harborlabs.dev", role: "builder", sentAt: "2026-12-10T15:20:00Z", expiresAt: "2026-12-17T15:20:00Z" },
  { id: "inv_2", email: "amara.diallo@harborlabs.dev", role: "viewer", sentAt: "2026-12-01T08:05:00Z", expiresAt: "2026-12-08T08:05:00Z" },
];

export default function InviteMembersExample() {
  const [pending, setPending] = useState(PENDING);
  const [link, setLink] = useState<InviteLink>({ url: "https://app.harborlabs.dev/join/k7q2-hx9w", expiresAt: "2026-12-19T09:00:00Z", role: "viewer" });
  const [outcome, setOutcome] = useState<"ok" | "fail">("ok");
  const [seats, setSeats] = useState<"5" | "none">("5");

  const invite = async (list: InviteDraft[]): Promise<InviteResult> => {
    await sleep(900);
    if (outcome === "fail") return { ok: false, error: "The mail service didn't answer. Nothing was sent; try again." };
    setPending((p) => [...list.map((d, i) => ({ id: `new_${p.length + i}_${d.email}`, email: d.email, role: d.role, sentAt: NOW, expiresAt: "2026-12-19T09:00:00Z" })), ...p]);
    return { ok: true };
  };

  return (
    <>
      <div className="mx-auto w-full max-w-[560px] py-6">
        <InviteMembers
          roles={ROLES}
          members={["maya@harborlabs.dev", "jun.park@harborlabs.dev"]}
          pending={pending}
          seatsLeft={seats === "5" ? Math.max(0, 5 - pending.length) : undefined}
          now={NOW}
          onInvite={invite}
          onResend={async (i) => {
            await sleep(600);
            setPending((p) => p.map((x) => (x.id === i.id ? { ...x, sentAt: NOW, expiresAt: "2026-12-19T09:00:00Z" } : x)));
            return { ok: true, message: `Sent again to ${i.email}.` };
          }}
          onRevoke={async (i) => {
            await sleep(500);
            setPending((p) => p.filter((x) => x.id !== i.id));
            return { ok: true };
          }}
          link={link}
          onResetLink={async () => {
            await sleep(700);
            const next = { url: `https://app.harborlabs.dev/join/${link.url.endsWith("hx9w") ? "p3vd-81nc" : "k7q2-hx9w"}`, expiresAt: "2026-12-19T09:00:00Z", role: "viewer" };
            setLink(next);
            return next;
          }}
        />
        <p className="mt-3 text-center text-[12px] text-muted-foreground">Try pasting: Theo &lt;theo@acme.io&gt;, lee@acme.io; sam@acme</p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Send">
            <SegmentedControl aria-label="Send result" size="sm" value={outcome} onValueChange={(v) => setOutcome(v as "ok" | "fail")} options={[{ value: "ok", label: "Succeeds" }, { value: "fail", label: "Fails" }]} />
          </PanelRow>
          <PanelRow label="Seats">
            <SegmentedControl aria-label="Seat limit" size="sm" value={seats} onValueChange={(v) => setSeats(v as "5" | "none")} options={[{ value: "5", label: "5 seats" }, { value: "none", label: "Unlimited" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
