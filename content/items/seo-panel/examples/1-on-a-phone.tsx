"use client";

import { SeoPanel } from "@/components/ui/some-uiux/blocks/content/seo-panel";
import { STRONG_POST } from "../demo";

export const title = "On a phone";

export default function SeoPanelPhone() {
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <SeoPanel input={STRONG_POST} />
    </div>
  );
}
