"use client";

import { useEffect, useRef, useState } from "react";
import { SuggestionComment, type SuggestionStatus } from "@/components/ui/some-uiux/suggestion-comment/suggestion-comment";

export const title = "Suggestion Comment";

const atlas = { id: "atlas", name: "Atlas", kind: "agent" as const, role: "Planner", icon: <span aria-hidden="true" className="grid place-items-center rounded-full bg-[#c2410c] text-[8px] leading-none font-semibold text-white before:content-['A']" /> };

export default function Example() {
  const [status, setStatus] = useState<SuggestionStatus>("open");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), []);

  return (
    <div className="flex w-full flex-col gap-3 px-4 py-10 sm:px-10">
      <p className="font-mono text-[11px] tracking-[0.08em] text-muted-foreground uppercase">Demo content</p>
      <SuggestionComment
        className="max-w-xl"
        author={atlas}
        time="09:20"
        target="Onboarding copy"
        note="Say why we ask for the name, and that it is not final."
        before="Name your workspace to continue."
        after="Name your workspace. Teammates see it in the invite, and you can change it later."
        status={status}
        onApply={() => {
          setStatus("applying");
          timer.current = setTimeout(() => setStatus("applied"), 900);
        }}
        onDismiss={() => setStatus("dismissed")}
        onUndo={() => setStatus("open")}
      />
    </div>
  );
}
