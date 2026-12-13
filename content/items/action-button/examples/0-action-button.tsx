"use client";

import { ActionButton } from "@/components/ui/some-uiux/action-button/action-button";

export const title = "Action Button";
export const flush = true;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

const Play = () => (
  <svg viewBox="0 0 16 16" fill="currentColor">
    <path d="M4.5 3.2v9.6a.5.5 0 0 0 .76.43l7.6-4.8a.5.5 0 0 0 0-.86l-7.6-4.8a.5.5 0 0 0-.76.43z" />
  </svg>
);
const Sync = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M13 6.5A5 5 0 0 0 3.8 4.6M3 2.5v2.6h2.6M3 9.5a5 5 0 0 0 9.2 1.9M13 13.5v-2.6h-2.6" />
  </svg>
);

export default function ActionButtonExample() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-3 px-4 py-10">
      <ActionButton icon={<Play />} workingLabel="Running" doneLabel="Passed" onAction={() => wait(1400)}>
        Run evals
      </ActionButton>
      <ActionButton variant="secondary" icon={<Sync />} workingLabel="Syncing" doneLabel="Synced" onAction={() => wait(1100)}>
        Sync now
      </ActionButton>
      <ActionButton
        variant="ghost"
        workingLabel="Retrying"
        onAction={async () => {
          await wait(900);
          throw new Error("Retry failed");
        }}
      >
        Retry (fails)
      </ActionButton>
    </div>
  );
}
