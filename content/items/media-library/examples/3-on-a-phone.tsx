"use client";

import { MediaLibrary } from "@/components/ui/some-uiux/blocks/content/media-library";
import { useDemoLibrary } from "../use-demo-library";

export const title = "On a phone";

export default function MediaLibraryPhone() {
  const lib = useDemoLibrary();
  const { onSmartSearch: _s, onSuggestTags: _t, onFocalChange: _f, onTagsChange: _g, ...handlers } = lib.handlers;
  void _s;
  void _t;
  void _f;
  void _g;
  return (
    <div className="mx-auto w-full max-w-[390px]">
      <MediaLibrary className="h-[34rem]" assets={lib.assets} {...handlers} />
    </div>
  );
}
