"use client";

import { PageCurl } from "@/components/ui/some-uiux/page-curl/page-curl";
import { TIDE_PAGES } from "./tide-zine";

export const title = "Page Curl";

export default function PageCurlExample() {
  return (
    <div className="mx-auto w-full max-w-[520px] py-6">
      <PageCurl label="Low Tide Walks, field guide" pages={TIDE_PAGES} ratio={0.74} />
    </div>
  );
}
