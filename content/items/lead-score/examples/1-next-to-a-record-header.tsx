"use client";

import { LeadScore } from "@/components/ui/some-uiux/blocks/crm/lead-score/lead-score";
import { RecordHeader } from "@/components/ui/some-uiux/blocks/crm/record-header";
import { demoAvatar } from "@/components/ui/some-uiux/blocks/crm/template-crm/demo-avatars";
import { LEADS, demoAnswer, sleep } from "./demo-data";

export const title = "Next to a record header";
export const flush = true;

const lead = LEADS.rising;

export default function LeadScoreRecordHeader() {
  return (
    <div className="px-4 pt-[41px] pb-10">
      <div className="mx-auto flex max-w-[520px] flex-col gap-4">
        <RecordHeader
          name="Ivo Brandt"
          role="CTO"
          company="Quill Mill"
          image={demoAvatar("Ivo Brandt")}
          stage={{ label: "Qualified", tone: "info" }}
          owner={{ name: "Sana Whitfield", src: demoAvatar("Sana Whitfield") }}
          as="h3"
        />
        <LeadScore
          score={lead.score}
          signals={lead.signals}
          history={lead.history}
          maxSignals={3}
          onExplain={async (ctx, signal) => {
            await sleep(1800, signal);
            return demoAnswer(lead, ctx);
          }}
        />
      </div>
    </div>
  );
}
