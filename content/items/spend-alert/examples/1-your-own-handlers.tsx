"use client";

import { useRef, useState } from "react";
import { SpendAlert, type SpendAlertConfig } from "@/components/ui/some-uiux/spend-alert/spend-alert";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Your own handlers";

const wait = (ms: number, signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal.addEventListener("abort", () => (clearTimeout(t), reject(signal.reason)), { once: true });
  });

// Brightline Dental, a fictional clinic group, pays per text message sent for appointment reminders.
export default function SpendAlertOwnHandlers() {
  const [last, setLast] = useState<SpendAlertConfig | null>(null);
  const saves = useRef(0);

  return (
    <>
      <SpendAlert
        className="mx-auto"
        title="Reminder texts"
        project="Brightline Dental"
        meter="SMS reminders"
        spent={412.6}
        period={{ month: "June", day: 11, length: 30, renews: "1 July" }}
        currency="USD"
        locale="en-US"
        initial={{ budget: 900, threshold: 60, channels: { email: true, chat: false, pager: false }, onLimit: "pause" }}
        marks={[25, 60, 100]}
        recipients={{ email: "front-desk@brightline.example", chat: "#clinic-ops", pager: "Practice manager" }}
        sender="Brightline alerts"
        savedNote="Kwame Mensah saved this on 2 June"
        onEdit={setLast}
        onSave={async (_config, signal) => {
          await wait(800, signal);
          saves.current += 1;
          if (saves.current === 1) throw new Error("The billing service timed out. Your changes are still here.");
        }}
        onTest={(_config, signal) => wait(900, signal)}
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="onEdit">
            <span className="text-[12.5px] text-muted-foreground tabular-nums">
              {last ? `budget ${last.budget}, alert at ${last.threshold}%, ${last.onLimit}` : "no edits yet; the first save fails on purpose"}
            </span>
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
