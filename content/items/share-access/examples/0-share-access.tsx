"use client";

import { useState } from "react";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ShareAccess, type ShareAccessContact, type ShareAccessMember, type ShareGeneralAccess } from "@/components/ui/some-uiux/share-access/share-access";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Share Access";

const MEMBERS: ShareAccessMember[] = [
  { id: "u1", name: "Maya Okafor", email: "maya.okafor@tidewater.example", role: "owner" },
  { id: "u2", name: "Theo Lindqvist", email: "theo.l@tidewater.example", role: "editor" },
  { id: "u3", name: "Ana Sofía Ruiz", email: "anasofia@tidewater.example", role: "commenter" },
  { id: "u4", name: "Kenji Arai", email: "kenji.arai@tidewater.example", role: "viewer" },
];

const DIRECTORY: ShareAccessContact[] = [
  { name: "Priya Natarajan", email: "priya.n@tidewater.example" },
  { name: "Pavel Horak", email: "pavel.horak@tidewater.example" },
  { name: "Noor Haddad", email: "noor@tidewater.example" },
  { name: "Nadia Ferreira", email: "nadia.ferreira@tidewater.example" },
  { name: "Lucas Moreau", email: "lucas.moreau@tidewater.example" },
  { name: "Theo Lindqvist", email: "theo.l@tidewater.example" },
  { name: "Grace Mensah", email: "grace.mensah@tidewater.example" },
];

const OUTCOMES = [
  { value: "ok", label: "Succeeds" },
  { value: "fail", label: "Fails" },
];
const ACCESS = [
  { value: "restricted", label: "Invite only" },
  { value: "link", label: "Anyone holding the link" },
];

const wait = (ms: number) => {
  const { promise, resolve } = Promise.withResolvers<void>();
  window.setTimeout(resolve, ms);
  return promise;
};

export default function ShareAccessExample() {
  const [members, setMembers] = useState(MEMBERS);
  const [access, setAccess] = useState<ShareGeneralAccess>("restricted");
  const [outcome, setOutcome] = useState("ok");
  return (
    <>
      <div className="mx-auto flex w-full max-w-[440px] justify-center p-4 sm:p-6">
        <ShareAccess
          title="Harbour sensor audit"
          members={members}
          onMembersChange={setMembers}
          access={access}
          onAccessChange={setAccess}
          directory={DIRECTORY}
          selfId="u1"
          link="https://docs.tidewater.example/d/harbour-sensor-audit"
          onInvite={async () => {
            await wait(900);
            if (outcome === "fail") throw new Error("The mail service is busy. Your chips are kept, try again in a moment.");
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Next invite">
            <SegmentedControl aria-label="Next invite" size="sm" value={outcome} onValueChange={setOutcome} options={OUTCOMES} />
          </PanelRow>
          <PanelRow label="Link sharing">
            <SegmentedControl aria-label="Link sharing" size="sm" value={access} onValueChange={(v) => setAccess(v as ShareGeneralAccess)} options={ACCESS} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
