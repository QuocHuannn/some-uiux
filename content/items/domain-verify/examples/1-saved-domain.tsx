"use client";

import { useState } from "react";
import { DomainVerify } from "@/components/ui/some-uiux/domain-verify/domain-verify";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Saved domain, checking on open";

export default function SavedDomainExample() {
  const [key, setKey] = useState(0);
  const [log, setLog] = useState("Checking");
  return (
    <div className="mx-auto grid w-full max-w-[640px] gap-3 p-4 sm:p-6">
      <DomainVerify
        key={key}
        title="Store domain"
        description="Your shop is reachable here once DNS is in place."
        defaultDomain="shop.kettleandcrumb.test"
        defaultAdded
        onPhaseChange={(p) => setLog(p === "verified" ? "Verified" : p === "fix" ? "Waiting for a fix" : p === "enter" ? "Removed" : p === "error" ? "Lookup failed" : "Checking")}
      />
      <div className="flex items-center justify-center gap-3 text-xs text-muted-foreground">
        <span>Status: {log}</span>
        <Button variant="secondary" size="xs" onClick={() => setKey((k) => k + 1)}>
          Start over
        </Button>
      </div>
    </div>
  );
}
