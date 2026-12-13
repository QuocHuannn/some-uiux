"use client";

import { useState } from "react";
import { PackageInfo } from "@/components/ui/some-uiux/package-info/package-info";
import { Button } from "@/components/ui/some-uiux/button";

export const title = "Package Info";

export default function PackageInfoExample() {
  const [undone, setUndone] = useState(false);
  return (
    <div className="mx-auto w-full max-w-[560px] py-4">
      <PackageInfo
        name="@acme/date-kit"
        version="^2.4.1"
        nextVersion={undone ? undefined : "3.0.0"}
        change={undone ? "none" : undefined}
        description="Parses, formats and adds dates across time zones, without a global locale."
        license="MIT"
        size={12_400}
        notes={
          undone ? (
            "Kept on 2.4.1."
          ) : (
            <>
              <strong className="font-medium">Breaking:</strong> <code className="font-mono text-[12.5px]">addMonths</code> now clamps to the last day of the month. The agent updated the 3 call sites in <code className="font-mono text-[12.5px]">src/billing</code>.
            </>
          )
        }
        dependencies={[
          { name: "@acme/tz-data", version: "2026.4.0" },
          { name: "tiny-plural", version: "1.2.0" },
          { name: "intl-polyfill-lite", version: "0.9.3" },
        ]}
        actions={
          <Button size="sm" variant="secondary" onClick={() => setUndone(!undone)}>
            {undone ? "Redo" : "Undo"}
          </Button>
        }
      />
    </div>
  );
}
