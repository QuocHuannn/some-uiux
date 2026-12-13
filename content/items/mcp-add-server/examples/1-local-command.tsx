"use client";

import { McpAddServer } from "@/components/ui/some-uiux/mcp-add-server/mcp-add-server";

export const title = "Local command, empty";

export default function LocalCommandExample() {
  return (
    <div className="mx-auto w-full max-w-[640px] py-2">
      <McpAddServer title="Connect a local server" defaultDraft={{ transport: "stdio" }} onAdd={() => {}} />
    </div>
  );
}
