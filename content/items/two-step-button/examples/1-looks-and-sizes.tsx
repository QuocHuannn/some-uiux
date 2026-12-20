"use client";

import { TwoStepButton } from "@/components/ui/some-uiux/two-step-button/two-step-button";

export const title = "Looks and sizes";
export const flush = true;

const Trash = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2.75 4.25h10.5M6.25 4.25V3a.75.75 0 0 1 .75-.75h2a.75.75 0 0 1 .75.75v1.25M4.25 4.25l.6 8.5a1 1 0 0 0 1 .93h4.3a1 1 0 0 0 1-.93l.6-8.5" />
  </svg>
);
const Branch = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" aria-hidden="true">
    <circle cx="4.5" cy="3.5" r="1.5" />
    <circle cx="4.5" cy="12.5" r="1.5" />
    <circle cx="11.5" cy="5" r="1.5" />
    <path d="M4.5 5v6M11.5 6.5c0 3-7 2-7 4.5" />
  </svg>
);

const later = () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  window.setTimeout(resolve, 700);
  return promise;
};

export default function LooksAndSizesExample() {
  return (
    <div className="mx-auto grid w-full max-w-[460px] justify-items-center gap-5 px-4 py-12">
      <div className="flex flex-wrap items-center justify-center gap-3">
        <TwoStepButton size="lg" icon={<Trash />} armedLabel="Press again to empty" doneLabel="Emptied" onConfirm={later}>
          Empty trash
        </TwoStepButton>
        <TwoStepButton variant="secondary" icon={<Branch />} armedLabel="Press again to delete" doneLabel="Deleted" onConfirm={later}>
          Delete branch
        </TwoStepButton>
        <TwoStepButton variant="ghost" size="sm" armedLabel="Again to leave" doneLabel="Left" onConfirm={later}>
          Leave project
        </TwoStepButton>
      </div>
      <p className="max-w-[34ch] text-center text-[12.5px] text-muted-foreground">Every state shares one width, so the second press lands on the same spot as the first.</p>
    </div>
  );
}
