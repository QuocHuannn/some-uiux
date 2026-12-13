"use client";

import { useState } from "react";
import { KeyboardShortcuts, groupsFromShortcuts, type Shortcut } from "@/components/ui/some-uiux/keyboard-shortcuts/keyboard-shortcuts";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Custom groups";

// The same list could feed useShortcuts; here it only feeds the sheet.
const SHORTCUTS: Shortcut[] = [
  { keys: "space", description: "Play or pause", group: "Playback" },
  { keys: "j", description: "Play backwards; press again to go faster", group: "Playback" },
  { keys: "k", description: "Stop", group: "Playback" },
  { keys: "l", description: "Play forwards; press again to go faster", group: "Playback" },
  { keys: "arrowleft", description: "One frame back", group: "Playback" },
  { keys: "arrowright", description: "One frame forward", group: "Playback" },
  { keys: "shift+arrowleft", description: "One second back", group: "Playback" },
  { keys: "shift+arrowright", description: "One second forward", group: "Playback" },
  { keys: "i", description: "Set the in point", group: "Timeline" },
  { keys: "o", description: "Set the out point", group: "Timeline" },
  { keys: "mod+x", description: "Cut the selected clip", group: "Timeline" },
  { keys: "mod+shift+d", description: "Split the clip under the playhead into two clips that can be moved apart", group: "Timeline" },
  { keys: "backspace", description: "Delete and close the gap", group: "Timeline" },
  { keys: "alt+arrowup", description: "Move the clip up one track", group: "Timeline" },
  { keys: "alt+arrowdown", description: "Move the clip down one track", group: "Timeline" },
  { keys: "plus", description: "Zoom in", group: "View" },
  { keys: "-", description: "Zoom out", group: "View" },
  { keys: "shift+z", description: "Fit the whole timeline", group: "View" },
  { keys: "mod+shift+e", description: "Export", group: "File" },
  { keys: "mod+s", description: "Save", group: "File" },
];

const GROUPS = groupsFromShortcuts(SHORTCUTS);

export default function CustomGroupsExample() {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState("on");

  return (
    <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 py-8 text-center">
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Editor shortcuts
      </Button>
      <p className="max-w-[340px] text-[13px] leading-5 text-muted-foreground">Four groups and twenty shortcuts built from one list. This sheet has no hotkey: it opens from the button only.</p>
      <KeyboardShortcuts groups={GROUPS} open={open} onOpenChange={setOpen} hotkey={false} title="Editor shortcuts" description="Work in the timeline without leaving the keyboard." filter={filter === "on"} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Filter field">
            <SegmentedControl
              aria-label="Filter field"
              size="sm"
              value={filter}
              onValueChange={setFilter}
              options={[
                { value: "on", label: "On" },
                { value: "off", label: "Off" },
              ]}
            />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
