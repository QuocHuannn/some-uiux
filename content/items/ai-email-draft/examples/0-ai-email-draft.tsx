"use client";

import { useEffect, useRef, useState } from "react";
import { AiEmailDraft, type DraftRequest } from "@/components/ui/some-uiux/blocks/crm/ai-email-draft/ai-email-draft";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel, PRESSED, UNPRESSED } from "@/components/docs/example-kit"
import { FACTS, SUBJECT, THREAD, TO, demoDraft, sleep } from "./demo-data";

export const title = "AI Email Draft";
export const flush = true;

export default function AiEmailDraftExample() {
  const [failDraft, setFailDraft] = useState(false);
  const [failSend, setFailSend] = useState(false);
  // The handlers read the toggles when they run, so a click flips the very next call.
  const fail = useRef({ draft: false, send: false });
  useEffect(() => {
    fail.current = { draft: failDraft, send: failSend };
  }, [failDraft, failSend]);

  const onDraft = async (req: DraftRequest, signal: AbortSignal) => {
    await sleep(1800, signal);
    if (fail.current.draft) {
      setFailDraft(false);
      throw new Error("The model timed out.");
    }
    return demoDraft(req);
  };
  const onSend = async () => {
    await sleep(1200);
    if (fail.current.send) {
      setFailSend(false);
      throw new Error("The mail server refused the message.");
    }
  };

  return (
    <>
      <div className="flex justify-center px-4 py-10">
        <AiEmailDraft to={TO} subject={SUBJECT} thread={THREAD} facts={FACTS} onDraft={onDraft} onSend={onSend} className="max-w-[552px]" />
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" aria-pressed={failDraft} className={failDraft ? PRESSED : UNPRESSED} onClick={() => setFailDraft((v) => !v)}>
            Fail the next draft
          </Button>
          <Button variant="secondary" size="sm" aria-pressed={failSend} className={failSend ? PRESSED : UNPRESSED} onClick={() => setFailSend((v) => !v)}>
            Fail the next send
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
