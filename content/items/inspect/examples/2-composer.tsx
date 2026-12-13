"use client";

import { InspectComposer } from "@/components/ui/some-uiux/illustrations/inspect/inspect";

export const title = "Composer";

export default function ComposerExample() {
  return (
    <div className="w-full px-4 py-10 sm:px-8 sm:py-14">
      <InspectComposer link={{ href: "/docs/chat-composer", label: "Open component" }} />
    </div>
  );
}
