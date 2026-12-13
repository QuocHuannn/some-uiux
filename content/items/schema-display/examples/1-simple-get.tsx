"use client";

import { SchemaDisplay } from "@/components/ui/some-uiux/schema-display/schema-display";

export const title = "A simple GET";

export default function SimpleGetExample() {
  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4 py-4">
      <SchemaDisplay
        method="GET"
        path="/health"
        summary="Service health"
        responses={[{ status: 200, description: "Up.", fields: [{ name: "ok", type: "boolean", required: true }, { name: "version", type: "string", example: "2026.12.1" }] }]}
      />
      <SchemaDisplay method="DELETE" path="/v1/sessions/:session_id" summary="Sign a session out" deprecated parameters={[{ name: "session_id", in: "path", type: "string", required: true }]} responses={[{ status: 204, description: "Signed out. No body." }]} />
    </div>
  );
}
