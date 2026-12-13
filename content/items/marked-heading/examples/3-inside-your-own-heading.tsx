"use client";

import { Mark, MarkedText } from "@/components/ui/some-uiux/marked-heading";
import { Button } from "@/components/ui/some-uiux/button";
import { INK } from "./_ink";

export const title = "Inside your own heading";
export const flush = true;

export default function InsideYourOwnHeadingExample() {
  return (
    <div className={`grid justify-items-start gap-6 px-5 py-12 sm:px-10 ${INK}`}>
      <h2 className="max-w-[14em] text-[40px] leading-[1.05] font-semibold tracking-[-0.035em] sm:text-[52px]">
        <MarkedText>
          Your reading list,{" "}
          <Mark kind="select" order={0}>
            tidied
          </Mark>{" "}
          before{" "}
          <Mark kind="scribble" order={1}>
            lunch
          </Mark>
          .
        </MarkedText>
      </h2>
      <Button size="sm">Get the app</Button>
    </div>
  );
}
