"use client";

import { SocialPost } from "@/components/ui/some-uiux/social-post";

export const title = "Long text";
export const flush = true;

const TEXT = `A week in, three things surprised me:

1. The empty states come with real copy. Two of them shipped as they were.
2. The inbox works from the keyboard, Escape back to the list included.
3. Dark mode took no overrides on top of our brand colour.

I wrote up the whole switch here: https://notes.example/switching-inboxes #shippingnotes @kestrel.labs`;

export default function SocialPostLongText() {
  return (
    <div className="flex min-h-[20rem] items-center justify-center px-4 py-10">
      <SocialPost
        className="w-full max-w-[460px]"
        name="Ivo Brandt"
        handle="ivo.builds"
        avatar="/demo/avatars/ivo-brandt.svg"
        text={TEXT}
        clamp={4}
        date="2026-11-20T16:40:00Z"
        href="https://murmur.example/@ivo.builds/posts/47760"
        source="site"
      />
    </div>
  );
}
