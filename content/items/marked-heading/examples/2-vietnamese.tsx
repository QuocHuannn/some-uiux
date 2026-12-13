"use client";

import { MarkedHeading } from "@/components/ui/some-uiux/marked-heading";
import { INK } from "./_ink";

export const title = "Vietnamese";
export const flush = true;

export default function VietnameseExample() {
  return (
    <div className={`px-5 py-12 sm:px-10 ${INK}`}>
      <MarkedHeading size="md" note="Dùng thử không mất phí" noteCorner="bottom-left" wrapperClassName="max-w-[600px]">
        {"Ghi [một lần]{select}, tìm lại [ở mọi nơi]{scribble}."}
      </MarkedHeading>
    </div>
  );
}
