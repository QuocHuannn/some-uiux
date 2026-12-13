"use client";

import type { ReactNode } from "react";
import { RelatedLinks } from "@/components/ui/some-uiux/related-links";

export const title = "Nothing linked yet";
export const flush = true;

function Case({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid content-start gap-2">
      <p className="text-[12.5px] text-muted-foreground">{label}</p>
      <div className="min-h-16 rounded-2xl border bg-card p-4">{children}</div>
    </div>
  );
}

export default function NothingLinkedExample() {
  return (
    <div className="grid gap-4 px-4 py-8 sm:grid-cols-3 sm:px-6">
      <Case label="Can edit">
        <RelatedLinks groups={[]} renderAdd={({ close }) => <button type="button" onClick={close} className="text-[13px] text-muted-foreground underline">Close</button>} />
      </Case>
      <Case label="Read-only">
        <RelatedLinks groups={[]} readOnly />
        <p className="text-[12.5px] text-muted-foreground">Nothing renders above this line.</p>
      </Case>
      <Case label="Read-only, with a footer">
        <RelatedLinks groups={[]} readOnly footer="1 ref not found yet: APP-12." />
      </Case>
    </div>
  );
}
