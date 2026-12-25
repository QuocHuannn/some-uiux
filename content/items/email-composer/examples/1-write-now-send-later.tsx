"use client";

import { EmailComposer } from "@/components/ui/some-uiux/email-composer/email-composer";
import { FAMILY } from "./demo-mail";

export const title = "Write now, send later";
export const flush = true;

/** Family in three time zones: a chip says what time it is there, and Send later waits for a decent hour. */
export default function SendLaterExample() {
  return (
    <div className="mx-auto w-full max-w-xl p-3 sm:py-8">
      <EmailComposer
        title="Dad’s seventieth"
        contacts={FAMILY}
        undoSeconds={3}
        defaultDraft={{ to: ["aiko@tanaka.example"], cc: ["leo@duarte.example", "maya@okafor.example"], subject: "A video for Dad", body: "Could each of you send me ten seconds of video by Sunday? A story, a song, anything but advice.\n\nI will cut them together for the cake." }}
        onSend={() => new Promise((r) => setTimeout(r, 500))}
      />
    </div>
  );
}
