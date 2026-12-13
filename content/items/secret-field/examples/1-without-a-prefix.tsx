"use client";

import { SecretField } from "@/components/ui/some-uiux/secret-field/secret-field";

export const title = "Without a prefix";

export default function SecretFieldNoPrefixExample() {
  return (
    <div className="flex w-full max-w-md flex-col gap-2 px-4 py-10">
      <div className="text-xs font-medium text-muted-foreground">Signing secret</div>
      <SecretField value="7d3a9f0c5e18b4a26f9d0c3e8b71a5f4" label="Signing secret" prefix={0} />
    </div>
  );
}
