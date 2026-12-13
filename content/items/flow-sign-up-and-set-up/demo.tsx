"use client";

import { useState } from "react";
import { SignUpAndSetUpFlow, type SignUpAndSetUpStage } from "@/components/ui/some-uiux/flows/sign-up-and-set-up";
import type { AuthResult } from "@/components/ui/some-uiux/blocks/auth/auth-utils";
import type { WizardStep } from "@/components/ui/some-uiux/blocks/setup/setup-wizard";
import type { ChecklistStep } from "@/components/ui/some-uiux/blocks/onboarding/onboarding-checklist";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { ExamplePanel } from "@/components/docs/example-kit";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** The demo's code: any other one is refused with the reason, as a real backend would. */
const CODE = "123456";

const STAGES: SignUpAndSetUpStage[] = ["sign-up", "setup", "checklist"];

interface Answers {
  workspace: string;
  team: string;
  goal: string;
}

function Journey({ start }: { start: number }) {
  const [answers, setAnswers] = useState<Answers>({ workspace: start > 0 ? "Northwind Ops" : "", team: "6-20", goal: "support" });
  const set = (p: Partial<Answers>) => setAnswers((a) => ({ ...a, ...p }));
  const [done, setDone] = useState<string[]>(["account", "workspace"]);
  const mark = (id: string) => setDone((d) => (d.includes(id) ? d : [...d, id]));

  const setupSteps: WizardStep[] = [
    {
      id: "workspace",
      title: "Name your workspace",
      description: "This is what your team sees when they sign in. You can rename it later.",
      validate: () => (answers.workspace.trim().length >= 2 ? null : "Give it a name of 2 letters or more."),
      children: (
        <Field label="Workspace name" id="flow-su-ws">
          <Input id="flow-su-ws" value={answers.workspace} onChange={(e) => set({ workspace: e.target.value })} placeholder="Northwind Ops" autoComplete="organization" />
        </Field>
      ),
    },
    {
      id: "team",
      title: "How many people will use it?",
      description: "We size the trial's seats to it.",
      children: (
        <RadioGroup
          aria-label="Team size"
          value={answers.team}
          onValueChange={(v) => set({ team: v })}
          options={[
            { value: "1-5", label: "Just a few", description: "1 to 5 people" },
            { value: "6-20", label: "A team", description: "6 to 20 people" },
            { value: "21+", label: "Several teams", description: "21 people or more" },
          ]}
        />
      ),
    },
    {
      id: "goal",
      title: "What will you use it for first?",
      description: "We set up the first screen around it.",
      children: (
        <RadioGroup
          aria-label="First use"
          value={answers.goal}
          onValueChange={(v) => set({ goal: v })}
          options={[
            { value: "support", label: "Answer support tickets" },
            { value: "research", label: "Research and reports" },
            { value: "ops", label: "Run back-office tasks" },
          ]}
        />
      ),
    },
  ];

  const checklist: ChecklistStep[] = [
    { id: "account", title: "Create your account", done: done.includes("account") },
    { id: "workspace", title: `Set up ${answers.workspace.trim() || "your workspace"}`, done: done.includes("workspace") },
    {
      id: "agent",
      title: "Connect your first agent",
      description: "Point an agent at the workspace so its runs show up here.",
      cta: { label: "Connect agent" },
      done: done.includes("agent"),
    },
    { id: "invite", title: "Invite a teammate", description: "Teammates can approve plans and read runs.", cta: { label: "Invite" }, done: done.includes("invite") },
    { id: "review", title: "Review your first run", description: "Open a finished run and read its trace.", cta: { label: "Open a run" }, locked: done.includes("agent") ? false : "Connect an agent first", done: done.includes("review") },
  ];

  return (
    <SignUpAndSetUpFlow
      defaultStage={STAGES[Math.min(2, Math.max(0, start))]}
      terms={<>This is a demo: use the code {CODE}. By signing up you agree to the Terms and the Privacy policy.</>}
      onSendCode={async (email): Promise<AuthResult> => {
        await sleep(700);
        return email.toLowerCase().includes("limit") ? { ok: false, error: "Too many attempts. Try again in 45s.", kind: "rate-limit", retryAfterS: 45 } : { ok: true };
      }}
      onVerify={async (_, code): Promise<AuthResult> => {
        await sleep(600);
        return code === CODE ? { ok: true } : { ok: false, error: `That code is not right. In this demo it is ${CODE}.`, kind: "invalid" };
      }}
      setupSteps={setupSteps}
      review={{
        title: "Check and finish",
        description: "You can change all of this in Settings.",
        children: (
          <dl className="grid grid-cols-[max-content_1fr] gap-x-6 gap-y-1.5 text-[13.5px]">
            <dt className="text-muted-foreground">Workspace</dt>
            <dd className="min-w-0 [overflow-wrap:anywhere]">{answers.workspace || "Not set"}</dd>
            <dt className="text-muted-foreground">People</dt>
            <dd>{answers.team}</dd>
            <dt className="text-muted-foreground">First use</dt>
            <dd>{{ support: "Support tickets", research: "Research and reports", ops: "Back-office tasks" }[answers.goal]}</dd>
          </dl>
        ),
      }}
      onFinishSetup={() => sleep(700)}
      checklist={checklist}
      checklistTitle="Get started"
      onStepAction={mark}
      completeTitle="You're all set"
      completeDescription="Your workspace is ready for its first real run."
    />
  );
}

/** The journey opened at `start` (0 sign up, 1 setup, 2 checklist), then live from there. */
export function SignUpAndSetUpDemo({ start }: { start: number }) {
  const [run, setRun] = useState(0);
  return (
    <>
      <div className="px-4 py-8 sm:py-10">
        <Journey key={run} start={start} />
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button variant="secondary" size="sm" onClick={() => setRun((n) => n + 1)}>
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
