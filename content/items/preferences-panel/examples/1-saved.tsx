"use client";

import { PreferencesPanel, type PreferenceSection } from "@/components/ui/some-uiux/preferences-panel/preferences-panel";

export const title = "Saved, in a past turn";

const SECTIONS: PreferenceSection[] = [
  {
    items: [
      { type: "switch", id: "autoMerge", label: "Merge when checks pass", value: true, current: false },
      {
        type: "choice",
        id: "review",
        label: "Reviews needed",
        value: "2",
        current: "1",
        options: [
          { value: "1", label: "1" },
          { value: "2", label: "2" },
          { value: "3", label: "3" },
        ],
      },
      { type: "switch", id: "drafts", label: "Run checks on drafts", value: false, current: false },
    ],
  },
];

export default function SavedExample() {
  return (
    <div className="mx-auto flex w-full max-w-[600px] flex-col py-4">
      <PreferencesPanel title="Branch rules for main" sections={SECTIONS} submitted />
    </div>
  );
}
