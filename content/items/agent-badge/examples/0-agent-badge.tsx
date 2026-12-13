"use client";

import { useState } from "react";
import { AgentBadge, type AgentBadgeScope, type AgentBadgeState } from "@/components/ui/some-uiux/agent-badge/agent-badge";
import { AgentAvatar } from "@/components/ui/some-uiux/illustrations/agent-avatar/agent-avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow, PRESSED, UNPRESSED } from "@/components/docs/example-kit";

export const title = "Agent Badge";
export const flush = true;

const SCOPES: AgentBadgeScope[] = [
  { id: "invoices:read", label: "invoices:read", granted: true },
  { id: "ledger:read", label: "ledger:read", granted: true },
  { id: "email:draft", label: "email:draft", granted: true },
  { id: "email:send", label: "email:send", granted: false },
  { id: "payments:write", label: "payments:write", granted: false },
];
const Check = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

export default function AgentBadgeExample() {
  const [state, setState] = useState<AgentBadgeState>("active");
  const [editable, setEditable] = useState(true);
  const [scopes, setScopes] = useState(SCOPES);
  const dead = state === "expired" || state === "revoked";
  return (
    <div className="bg-[radial-gradient(circle,color-mix(in_srgb,var(--foreground)_14%,transparent)_1px,transparent_1.2px)] [background-size:16px_16px] px-4 pt-14 pb-14">
      <AgentBadge
        issuer="Halvorsen Ltd"
        agent={{ name: "Invoice clerk", role: "Finance ops", avatar: <AgentAvatar size={48} label="" paused tone="light" /> }}
        scopes={scopes}
        onScopeToggle={editable ? (id) => setScopes((s) => s.map((x) => (x.id === id ? { ...x, granted: !x.granted } : x))) : undefined}
        cap={{ spent: 12.4, limit: 40 }}
        expires={state === "expired" ? { label: "0 days", left: 0 } : { label: "14 days", left: 0.47 }}
        keyTail="4f2a"
        state={state}
        check={state === "checked" ? { tool: "ledger:read", ok: true, at: "just now" } : state === "denied" ? { tool: "payments:write", ok: false, reason: "not on the badge" } : undefined}
        footer={
          !dead && (
            <Button variant="secondary" size="sm" className="w-full" onClick={() => setState("revoked")}>
              Revoke
            </Button>
          )
        }
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(v) => setState(v as AgentBadgeState)} options={[{ value: "active", label: "Active" }, { value: "checked", label: "Let through" }, { value: "denied", label: "Turned away" }, { value: "expired", label: "Expired" }, { value: "revoked", label: "Revoked" }]} />
          </PanelRow>
        </PanelControls>
        <div>
          <Button variant="secondary" size="sm" aria-pressed={editable} icon={editable ? <Check /> : undefined} className={editable ? PRESSED : UNPRESSED} onClick={() => setEditable((v) => !v)}>
            Editable scopes
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
