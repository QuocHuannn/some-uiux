"use client";

import { useState } from "react";
import { SessionsDevices, type DeviceSession } from "@/components/ui/some-uiux/sessions-devices/sessions-devices";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Sessions & devices";

const NOW = Date.parse("2026-12-12T09:30:00Z");
const SESSIONS: DeviceSession[] = [
  { id: "s1", kind: "laptop", client: "Browser 131", os: "macOS 15", location: "Hanoi, Vietnam", ip: "203.113.42.18", lastActive: "2026-12-12T09:29:00Z", signedInAt: "2026-12-01T02:14:00Z", current: true },
  { id: "s2", kind: "cli", client: "Harbor CLI 2.4.0", os: "Linux", location: "Frankfurt, Germany", ip: "18.192.7.44", lastActive: "2026-12-12T07:02:00Z", signedInAt: "2026-11-20T10:00:00Z" },
  { id: "s3", kind: "phone", client: "Harbor for iOS 5.2", os: "iOS 19", location: "Hanoi, Vietnam", ip: "113.161.9.201", lastActive: "2026-12-11T21:40:00Z", signedInAt: "2026-10-03T08:22:00Z" },
  { id: "s4", kind: "desktop", client: "Browser 128", os: "Windows 11", location: "São Paulo, Brazil", ip: "177.71.230.5", lastActive: "2026-12-12T04:15:00Z", signedInAt: "2026-12-12T04:10:00Z", unrecognized: true },
  { id: "s5", kind: "tablet", client: "Browser 130", os: "iPadOS 19", location: "Da Nang, Vietnam", ip: "14.232.18.90", lastActive: "2026-11-18T12:00:00Z", signedInAt: "2026-09-14T03:30:00Z" },
];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function SessionsDevicesExample() {
  const [sessions, setSessions] = useState(SESSIONS);
  const [state, setState] = useState<"list" | "loading" | "fails">("list");
  return (
    <>
      <div className="w-full max-w-[680px]">
        <SessionsDevices
          sessions={sessions}
          now={NOW}
          loading={state === "loading"}
          onSignOut={async (id) => {
            await sleep(700);
            if (state === "fails") return { ok: false, error: "Couldn't sign that session out. Try again." };
            setSessions((s) => s.filter((x) => x.id !== id));
            return { ok: true };
          }}
          onSignOutOthers={async () => {
            await sleep(900);
            if (state === "fails") return { ok: false, error: "Couldn't sign the other sessions out. Try again." };
            setSessions((s) => s.filter((x) => x.current));
            return { ok: true };
          }}
          onSecure={() => undefined}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="State">
            <SegmentedControl aria-label="State" size="sm" value={state} onValueChange={(x) => setState(x as typeof state)} options={[{ value: "list", label: "List" }, { value: "loading", label: "Loading" }, { value: "fails", label: "Errors" }]} />
          </PanelRow>
          <PanelRow label="Data">
            <Button size="xs" variant="secondary" onClick={() => setSessions(SESSIONS)}>
              Reset sessions
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
