"use client";

import { PostEditor } from "@/components/ui/some-uiux/blocks/content/post-editor";
import { SeoPanel } from "@/components/ui/some-uiux/blocks/content/seo-panel";
import { MEDIA_ASSETS } from "../../media-library/demo";
import { EMPTY_DRAFT, TAG_OPTIONS } from "../demo";
import { useDemoEditor } from "../use-demo-editor";

export const title = "A new post";

export default function PostEditorNew() {
  const ed = useDemoEditor(EMPTY_DRAFT);
  const { draft } = ed;
  return (
    <PostEditor
      draft={draft}
      onDraftChange={ed.setDraft}
      status={ed.status}
      {...ed.autosave}
      onPublish={ed.onPublish}
      assist={ed.assist}
      assets={MEDIA_ASSETS.filter((a) => a.kind === "image")}
      tagOptions={TAG_OPTIONS}
      seo={<SeoPanel input={{ title: draft.title, description: draft.description, slug: draft.slug, body: draft.body, hasCover: !!draft.cover, coverAlt: draft.cover?.alt }} />}
    />
  );
}
