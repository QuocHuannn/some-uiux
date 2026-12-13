"use client";

import { AiEmailDraft, type DraftRequest } from "@/components/ui/some-uiux/blocks/crm/ai-email-draft/ai-email-draft";
import { FACTS, SUBJECT, THREAD, TO, demoDraft, sleep } from "./demo-data";

export const title = "On a phone";
export const flush = true;

const onDraft = async (req: DraftRequest, signal: AbortSignal) => {
  await sleep(1800, signal);
  return demoDraft(req);
};
const onSend = () => sleep(1200);

export default function AiEmailDraftPhone() {
  return (
    <div className="flex justify-center px-4 py-10">
      <AiEmailDraft to={TO} subject={SUBJECT} thread={THREAD} facts={FACTS} onDraft={onDraft} onSend={onSend} defaultTone="direct" defaultLength="short" className="max-w-[366px]" />
    </div>
  );
}
