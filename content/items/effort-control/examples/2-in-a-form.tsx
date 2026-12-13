"use client";

import { useState } from "react";
import { EffortControl } from "@/components/ui/some-uiux/effort-control/effort-control";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "In a form";

export default function EffortControlFormExample() {
  const [submitted, setSubmitted] = useState("effort=deep");
  return (
    <form
      className="mx-auto w-full max-w-[400px]"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        setSubmitted(`effort=${String(data.get("effort"))}`);
      }}
    >
      <EffortControl label="Default for this workspace" name="effort" defaultValue="deep" hint="New runs in this workspace start here." />
      <div className="mt-4 flex items-center justify-between gap-3">
        <code role="status" className="text-[12.5px] text-muted-foreground">
          {submitted}
        </code>
        <Button type="submit" size="sm">
          Save default
        </Button>
      </div>
    </form>
  );
}
