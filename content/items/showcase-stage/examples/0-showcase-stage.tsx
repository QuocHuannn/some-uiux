"use client";

import { useEffect, useState } from "react";
import { ShowcaseStage } from "@/components/ui/some-uiux/illustrations/showcase-stage/showcase-stage";
import { DEPLOY, approvalDemo } from "@/components/ui/some-uiux/illustrations/inspect/inspect";
import { ApprovalPrompt } from "@/components/ui/some-uiux/approval-prompt/approval-prompt";
import { Button } from "@/components/ui/some-uiux/button";
import { cn } from "@/lib/some-uiux/utils";
import type { Actor, Approval } from "@/lib/some-uiux/types";
import { ExamplePanel, PRESSED } from "@/components/docs/example-kit";

export const title = "Showcase Stage";

const TOGGLE = "px-2.5 text-muted-foreground shadow-[0_0_0_1px_color-mix(in_srgb,var(--foreground)_14%,transparent)]";
const ACTORS: Actor[] = [...DEPLOY, { id: "security", type: "agent", label: "Security agent" }, { id: "billing", type: "agent", label: "Billing agent" }];

function Neighbour({ actor, title, detail, now }: { actor: string; title: string; detail: string; now: number }) {
  const approvals: Approval[] = [{ id: actor, actor, title, detail, requestedAt: now - 60_000 }];
  return <div className="mx-auto w-[24rem] max-w-full pb-3"><ApprovalPrompt actors={ACTORS} approvals={approvals} live={false} /></div>;
}

export default function ShowcaseStageExample() {
  const [still, setStill] = useState(false);
  const [run, setRun] = useState(0);
  // The requests carry times: render them on the client only, so they do not differ from the server's.
  const [now, setNow] = useState<number | null>(null);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setNow(Date.now()), []);
  if (now === null) return <div className="min-h-[24rem]" />;
  return (
    <>
      <div className="w-full px-4 py-10 sm:px-8 sm:py-14">
        <ShowcaseStage
          key={run}
          still={still}
          label="Approval prompt, with notes"
          before={<Neighbour now={now} actor="security" title="Rotate the staging API key" detail={"1 key, 2 services\nOld key revoked after 10 minutes"} />}
          after={<Neighbour now={now} actor="billing" title="Send 18 invoice reminders" detail={"18 customers, 3 days overdue\nTemplate: gentle reminder"} />}
          comments={[
            { target: "article > div:first-child", text: "Who is asking, and how long it has waited" },
            { target: "[data-slot=code-block]", text: "What changes, in plain words, before anything runs" },
            { target: "article > div:last-child > button:last-child", text: "The agent asks before it deploys" },
          ]}
        >
          <div className="mx-auto w-[24rem] max-w-full pb-3">
            <ApprovalPrompt actors={DEPLOY} approvals={approvalDemo(now, "pending")} live={false} />
          </div>
        </ShowcaseStage>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="ghost" size="sm" aria-pressed={still} className={cn(TOGGLE, still && PRESSED)} onClick={() => setStill((v) => !v)}>
              Still frame
            </Button>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setRun((r) => r + 1)}>
            Replay
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
