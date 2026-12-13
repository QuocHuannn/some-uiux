"use client";

import { EnvironmentVariables } from "@/components/ui/some-uiux/environment-variables/environment-variables";

export const title = "Empty";

export default function EmptyExample() {
  return (
    <div className="mx-auto w-full max-w-[560px] py-4">
      <EnvironmentVariables variables={[]} environment="Development" empty="This sandbox runs with no variables of its own." />
    </div>
  );
}
