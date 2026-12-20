"use client";

import { DecodeText } from "@/components/ui/some-uiux/text-animation/decode-text";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export const title = "Scramble on hover";

const LINKS = ["Archive", "Shortcuts", "Status", "Changelog"];

export default function DecodeTextHoverExample() {
  return (
    <nav aria-label="Console" className="flex flex-col items-center gap-4 px-5 py-12">
      <ul className="flex flex-wrap justify-center gap-x-2 gap-y-2">
        {LINKS.map((l) => (
          <li key={l}>
            <a href="#console" className={cn(focusRing, "inline-flex h-9 items-center rounded-md px-3 text-[14px] font-medium text-foreground hover:bg-muted")}>
              <DecodeText text={l} startComplete replayOnHover duration={520} charset="symbols" mono />
            </a>
          </li>
        ))}
      </ul>
      <p className="text-[13px] text-muted-foreground">Hover, Tab or tap a link: its label scrambles and settles in half a second.</p>
    </nav>
  );
}
