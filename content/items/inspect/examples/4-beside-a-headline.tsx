"use client";

import { InspectAgentCard, InspectComposer } from "@/components/ui/some-uiux/illustrations/inspect/inspect";

export const title = "Beside a headline";

const INPUT_FIRST = [
  { target: "textarea", name: "Input" },
  { target: "div.mt-1.flex.items-center", name: "Toolbar" },
  { target: "button[aria-label=Send]", name: "Send" },
];
const root = (el: HTMLElement) => el.firstElementChild as HTMLElement | null;
const HEADER_FIRST = [
  { target: (el: HTMLElement) => root(el)?.firstElementChild, name: "Header" },
  { target: "ul > li:first-child", name: "Call" },
  { target: (el: HTMLElement) => root(el)?.lastElementChild, name: "Rate" },
];

export default function BesideAHeadlineExample() {
  return (
    <div className="grid w-full grid-cols-2 items-start gap-4 p-6">
      <InspectComposer mirror states={[]} parts={INPUT_FIRST} delay={1100} />
      <InspectAgentCard states={[]} parts={HEADER_FIRST} delay={1100} />
    </div>
  );
}
