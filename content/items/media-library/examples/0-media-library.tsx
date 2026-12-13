"use client";

import { useState } from "react";
import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";
import { MediaLibrary, type MediaView } from "@/components/ui/some-uiux/blocks/content/media-library";
import { useDemoLibrary } from "../use-demo-library";

export const title = "Media Library";

export default function MediaLibraryExample() {
  const lib = useDemoLibrary();
  const [view, setView] = useState<MediaView>("grid");
  const [loading, setLoading] = useState(false);
  const { onSmartSearch: _s, onSuggestTags: _t, onFocalChange: _f, onTagsChange: _g, ...handlers } = lib.handlers;
  void _s;
  void _t;
  void _f;
  void _g;
  return (
    <>
      <MediaLibrary className="h-[34rem]" assets={lib.assets} view={view} onViewChange={setView} loading={loading} accept="image/*,video/*,audio/*,.pdf" maxSize={50 * 1024 * 1024} {...handlers} />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="View">
            <SegmentedControl
              aria-label="View"
              size="sm"
              value={view}
              onValueChange={(v) => setView(v as MediaView)}
              options={[
                { value: "grid", label: "Grid" },
                { value: "list", label: "List" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={loading} onPressedChange={setLoading}>
              Loading
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={lib.fail} onPressedChange={lib.setFail}>
              Fail the next call
            </Toggle>
          </div>
          <Button variant="secondary" size="sm" onClick={() => { lib.reset(); setView("grid"); setLoading(false); }}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
