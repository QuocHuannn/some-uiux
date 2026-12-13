"use client";

import { useState } from "react";
import { AccessDenied } from "@/components/ui/some-uiux/access-denied/access-denied";
import type { AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import { Avatar } from "@/components/ui/some-uiux/avatar";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Access denied";
export const flush = true;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export default function AccessDeniedExample() {
  const [status, setStatus] = useState<"401" | "403">("403");
  const [run, setRun] = useState(0);
  const [note, setNote] = useState<string | null>(null);

  const request = async (): Promise<AuthResult> => {
    await sleep(900);
    return { ok: true };
  };
  const withdraw = async (): Promise<AuthResult> => {
    await sleep(600);
    return { ok: true };
  };

  return (
    <>
      <div className="bg-background">
        <AccessDenied
          key={`${status}-${run}`}
          status={status === "401" ? 401 : 403}
          as="h2"
          fullHeight={false}
          resource="Q3 planning board"
          onSignIn={() => setNote("Demo: this would open sign-in and return to the board.")}
          account={{ name: "Maya Okafor", email: "maya@harborlabs.dev", avatar: <Avatar size="sm" label="Maya Okafor" src="/demo/avatars/maya-okafor.svg" decorative /> }}
          onSwitchAccount={() => setNote("Demo: this would open the account switcher.")}
          roles={[
            { value: "view", label: "Viewer" },
            { value: "comment", label: "Commenter" },
            { value: "edit", label: "Editor" },
          ]}
          approver="the board's owners"
          onRequestAccess={request}
          onWithdrawRequest={withdraw}
          home={{ href: "#home", label: "Back to boards" }}
        />
        <p role="status" className="min-h-8 px-4 pb-4 text-center text-[12px] text-muted-foreground">
          {note}
        </p>
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Status">
            <SegmentedControl
              aria-label="Status"
              size="sm"
              value={status}
              onValueChange={(v) => {
                setStatus(v as "401" | "403");
                setNote(null);
              }}
              options={[
                { value: "401", label: "401 Sign in" },
                { value: "403", label: "403 No access" },
              ]}
            />
          </PanelRow>
          <PanelRow label="Demo">
            <Button
              size="xs"
              variant="secondary"
              onClick={() => {
                setRun((r) => r + 1);
                setNote(null);
              }}
            >
              Start over
            </Button>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
