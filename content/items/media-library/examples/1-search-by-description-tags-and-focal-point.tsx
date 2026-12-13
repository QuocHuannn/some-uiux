"use client";

import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";
import { MediaLibrary } from "@/components/ui/some-uiux/blocks/content/media-library";
import { useDemoLibrary } from "../use-demo-library";

export const title = "Search by description, tags and focal point";

export default function MediaLibrarySmart() {
  const lib = useDemoLibrary();
  return (
    <>
      <div className="flex flex-col gap-3">
        <MediaLibrary className="h-[34rem]" assets={lib.assets} accept="image/*" {...lib.handlers} />
        <p className="text-[12.5px] text-muted-foreground">Turn on Describe and try people around a table, morning light or water at dusk. Open market-stalls.jpg to move its focal point.</p>
      </div>
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Toggle variant="outline" size="sm" pressed={lib.fail} onPressedChange={lib.setFail}>
            Fail the next call
          </Toggle>
          <Button variant="secondary" size="sm" onClick={lib.reset}>
            Reset
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
