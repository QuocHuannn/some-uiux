"use client";

import { Toggle } from "@/components/ui/some-uiux/toggle-group";
import { Button } from "@/components/ui/some-uiux/button";
import { ExamplePanel } from "@/components/docs/example-kit";
import { PostEditor } from "@/components/ui/some-uiux/blocks/content/post-editor";
import { SeoPanel } from "@/components/ui/some-uiux/blocks/content/seo-panel";
import { MEDIA_ASSETS } from "../../media-library/demo";
import { STRONG_DRAFT, TAG_OPTIONS, demoCommand, demoSuggestNext } from "../demo";
import { useDemoEditor } from "../use-demo-editor";

export const title = "Post Editor";

export default function PostEditorExample() {
  const ed = useDemoEditor(STRONG_DRAFT);
  const { draft } = ed;
  const t = ed.toggles;
  return (
    <>
      <PostEditor
        className="min-h-[40rem]"
        draft={draft}
        onDraftChange={ed.setDraft}
        status={ed.status}
        {...ed.autosave}
        onPublish={ed.onPublish}
        assist={ed.assist}
        assets={MEDIA_ASSETS.filter((a) => a.kind === "image")}
        tagOptions={TAG_OPTIONS}
        suggestNext={demoSuggestNext}
        aiCommand={demoCommand}
        underlines
        preflight
        seo={<SeoPanel input={{ title: draft.title, description: draft.description, slug: draft.slug, body: draft.body, hasCover: !!draft.cover, coverAlt: draft.cover?.alt }} image={draft.cover ? { url: draft.cover.url, alt: draft.cover.alt } : undefined} />}
      />
      <ExamplePanel>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Toggle variant="outline" size="sm" pressed={t.failAssist} onPressedChange={t.setFailAssist}>
              Fail the next assistant call
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={t.failPublish} onPressedChange={t.setFailPublish}>
              Fail the next publish
            </Toggle>
            <Toggle variant="outline" size="sm" pressed={t.offline} onPressedChange={t.setOffline}>
              Autosave is offline
            </Toggle>
          </div>
          <Button variant="secondary" size="sm" onClick={() => ed.reset(STRONG_DRAFT)}>
            Start over
          </Button>
        </div>
      </ExamplePanel>
    </>
  );
}
