"use client";

import { LogViewer } from "@/components/ui/some-uiux/log-viewer/log-viewer";
import { BUILD_LOG } from "../log-data";

export const title = "A build with colours";
export const flush = true;

const PICKED = { from: 13, to: 13 };

export default function BuildLogExample() {
  return (
    <div className="mx-auto w-full max-w-4xl p-3 sm:p-6">
      <LogViewer label="Build 1,482" lines={BUILD_LOG} state="ended" defaultTimeFormat="elapsed" defaultSelection={PICKED} hashPrefix="build-L" fileName="build-1482.log" height={420} />
    </div>
  );
}
