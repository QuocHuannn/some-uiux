"use client";

import { UxVerification, type UxReport } from "@/components/ui/some-uiux/ux-verification/ux-verification";

export const title = "Running, failed, missing screenshots";

const PARTIAL: UxReport = {
  title: "Settings page verified",
  subtitle: "app.lumen.dev/settings · 1280 × 800",
  checks: [
    { id: "save", title: "Save is disabled until something changes", status: "passed", action: "Opened /settings" },
    { id: "toast", title: "A saved toast appears and goes after 4 s", subtitle: "The screenshot could not be read back from the browser.", status: "warning", screenshot: { src: "data:image/png;base64,AAAA" } },
  ],
};

export default function RunningAndErrorsExample() {
  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-4 py-4">
      <UxVerification state="running" runningText="Checking the sign-up form at 390px (3 of 5)." />
      <UxVerification state="error" error="The browser closed before the checklist finished (exit code 1)." />
      <UxVerification report={PARTIAL} />
    </div>
  );
}
