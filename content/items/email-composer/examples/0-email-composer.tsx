"use client";

import { EmailComposer } from "@/components/ui/some-uiux/email-composer/email-composer";
import { demoUpload, NEIGHBOURS } from "./demo-mail";

export const title = "Email Composer";
export const flush = true;

const upload = demoUpload();

export default function EmailComposerExample() {
  return (
    <div className="mx-auto w-full max-w-2xl p-3 sm:py-8">
      <EmailComposer
        contacts={NEIGHBOURS}
        from="priya@orchardlane.example"
        upload={upload}
        defaultDraft={{
          to: ["ana@costa.example", "jonas.berg@post.example"],
          subject: "Street party on the 21st",
          body: "Hi both,\n\nThe street is ours from noon to ten. Could you look at the plan before Thursday and tell me where the tables should go?\n\nAna, is your oven still up for forty small quiches?\n\nPriya, number 9",
          attachments: [{ name: "Where everything goes.pdf", size: 1_240_000, type: "application/pdf" }],
        }}
        onSend={() => new Promise((r) => setTimeout(r, 700))}
      />
    </div>
  );
}
