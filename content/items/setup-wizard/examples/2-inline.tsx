"use client";

import { useState } from "react";
import { SetupWizard, type WizardStep } from "@/components/ui/some-uiux/blocks/setup/setup-wizard";
import { Button } from "@/components/ui/some-uiux/button";
import { Field, Input } from "@/components/ui/some-uiux/input";
import { RadioGroup } from "@/components/ui/some-uiux/radio-group";
import { ExamplePanel } from "@/components/docs/example-kit";

export const title = "Inline";

const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

const SOURCES = [
  { value: "orders", label: "orders-primary", description: "Postgres 16, 42 GB" },
  { value: "assets", label: "asset-bucket", description: "Object storage, 310 GB" },
  { value: "legacy", label: "billing-legacy", description: "MySQL 5.7, 8 GB" },
];
const CADENCE = [
  { value: "hourly", label: "Every hour", description: "Smallest gap, most storage" },
  { value: "nightly", label: "Every night", description: "The usual choice" },
  { value: "weekly", label: "Every Sunday", description: "For data that rarely changes" },
];
const label = (list: typeof SOURCES, v: string) => list.find((o) => o.value === v)?.label ?? v;

export default function SetupWizardInlineExample() {
  const [source, setSource] = useState("orders");
  const [cadence, setCadence] = useState("nightly");
  const [time, setTime] = useState("02:30");
  const [days, setDays] = useState("30");
  const [notify, setNotify] = useState("");
  const [current, setCurrent] = useState(0);
  const [round, setRound] = useState(0);

  const keep = Number(days);
  const steps: WizardStep[] = [
    {
      id: "source",
      title: "What to back up",
      summary: label(SOURCES, source),
      children: <RadioGroup aria-label="Source" value={source} onValueChange={setSource} options={SOURCES} />,
    },
    {
      id: "schedule",
      title: "When it runs",
      description: "Times are in the server's zone, UTC+7.",
      summary: cadence === "hourly" ? "Every hour" : `${label(CADENCE, cadence)} at ${time}`,
      validate: () => (cadence !== "hourly" && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? "Use a 24-hour time such as 02:30." : null),
      children: (
        <div className="grid gap-4">
          <RadioGroup aria-label="How often" value={cadence} onValueChange={setCadence} options={CADENCE} />
          {cadence !== "hourly" && (
            <Field label="Start at" id="wzi-time" hint="24-hour clock">
              <Input id="wzi-time" value={time} onChange={(e) => setTime(e.target.value)} inputMode="numeric" className="max-w-32" />
            </Field>
          )}
        </div>
      ),
    },
    {
      id: "retention",
      title: "How long to keep it",
      summary: Number.isInteger(keep) && keep > 0 ? `${keep} ${keep === 1 ? "day" : "days"}` : undefined,
      validate: () => (Number.isInteger(keep) && keep >= 1 && keep <= 365 ? null : "Keep backups between 1 and 365 days."),
      children: (
        <Field label="Days" id="wzi-days" hint="Older copies are deleted after this.">
          <Input id="wzi-days" value={days} onChange={(e) => setDays(e.target.value)} inputMode="numeric" className="max-w-32" />
        </Field>
      ),
    },
    {
      id: "notify",
      title: "Who hears about failures",
      optional: true,
      summary: notify.trim() || "Nobody",
      children: (
        <Field label="Email" id="wzi-notify">
          <Input id="wzi-notify" type="email" value={notify} onChange={(e) => setNotify(e.target.value)} placeholder="oncall@yourteam.example" />
        </Field>
      ),
    },
    {
      id: "check",
      title: "Trial snapshot",
      description: "Next takes a small read-only snapshot to prove the job can reach the source.",
      summary: "Snapshot read back in full",
      validate: async () => {
        await sleep(1200);
        return source === "legacy" ? "billing-legacy refused a read-only snapshot. Grant the backup role REPLICATION, or pick another source." : null;
      },
      children: (
        <p className="text-[13.5px] text-muted-foreground">
          About 20 MB from <span className="font-medium text-foreground">{label(SOURCES, source)}</span>, deleted right after.
        </p>
      ),
    },
  ];

  return (
    <>
      <div className="mx-auto w-full max-w-xl">
        <SetupWizard
          key={round}
          layout="inline"
          aria-label="Backup job"
          steps={steps}
          current={current}
          onCurrentChange={setCurrent}
          review={{
            title: "Turn it on",
            description: "The first run starts at the next scheduled time.",
            children: <p className="text-[13.5px]">Everything above is set. You can edit any step before you turn the job on.</p>,
          }}
          finishLabel="Turn on backups"
          onFinish={() => sleep(700)}
          success={{ title: "Backups are on", description: `${label(SOURCES, source)} is backed up ${cadence === "hourly" ? "every hour" : `${label(CADENCE, cadence).toLowerCase()} at ${time}`}.` }}
        />
        <p className="mt-3 text-center text-[12px] text-muted-foreground">Demo: pick billing-legacy to see the trial snapshot fail.</p>
      </div>
      <ExamplePanel>
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="secondary"
            onClick={() => {
              setCurrent(0);
              setRound((n) => n + 1);
            }}
          >
            Restart
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
