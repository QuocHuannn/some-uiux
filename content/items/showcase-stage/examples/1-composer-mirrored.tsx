"use client";

import { ShowcaseStage } from "@/components/ui/some-uiux/illustrations/showcase-stage/showcase-stage";
import { ComposerSubject } from "@/components/ui/some-uiux/illustrations/inspect/inspect";

export const title = "Composer, mirrored";

export default function ComposerMirroredExample() {
  return (
    <div className="w-full px-4 py-10 sm:px-8 sm:py-14">
      <ShowcaseStage
        mirror
        label="Chat composer, with notes"
        before={<div className="mx-auto w-[26rem] max-w-full"><ComposerSubject value="Draft the release notes for 2.4 from the merged pull requests" /></div>}
        after={<div className="mx-auto w-[26rem] max-w-full"><ComposerSubject value="Which tests failed on main last night?" /></div>}
        comments={[
          { target: "textarea", text: "Ask in plain words; Shift+Enter for a new line" },
          { target: "button[aria-label='Add files and more']", text: "Attach files, a link or a past run" },
          { target: "button[aria-label=Send]", text: "Send, or stop a run halfway" },
        ]}
      >
        <div className="mx-auto w-[26rem] max-w-full">
          <ComposerSubject value="Summarise last night's failed runs and suggest one fix each" />
        </div>
      </ShowcaseStage>
    </div>
  );
}
