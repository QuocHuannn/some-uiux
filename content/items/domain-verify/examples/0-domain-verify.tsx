"use client";

import { useEffect, useRef, useState } from "react";
import { DomainVerify, simulateCheck } from "@/components/ui/some-uiux/domain-verify/domain-verify";
import { Switch } from "@/components/ui/some-uiux/switch";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Domain Verify";

export default function DomainVerifyExample() {
  const [failNext, setFailNext] = useState(false);
  const fail = useRef(failNext);
  useEffect(() => {
    fail.current = failNext;
  }, [failNext]);

  return (
    <>
      <div className="mx-auto w-full max-w-[640px] p-4 sm:p-6">
        <DomainVerify
          title="Help center domain"
          description="Serve your help articles from your own address."
          defaultDomain="https://Help.Orchardnotes.test/articles"
          lookup={async ({ records, signal, poll, round }) => {
            await new Promise<void>((resolve, reject) => {
              const t = setTimeout(resolve, 650);
              signal.addEventListener("abort", () => {
                clearTimeout(t);
                reject(new DOMException("Aborted", "AbortError"));
              });
            });
            if (fail.current) {
              setFailNext(false);
              throw new Error("Two resolvers timed out. Try again in a moment.");
            }
            return simulateCheck(records, poll, round);
          }}
        />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Failure">
            <Switch checked={failNext} onCheckedChange={setFailNext} label="Fail the next lookup" />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </>
  );
}
