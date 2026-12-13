"use client";

import { SocialPost } from "@/components/ui/some-uiux/social-post";

export const title = "Compact, with initials and with media";
export const flush = true;

export default function SocialPostCompactWall() {
  return (
    <div className="grid items-start gap-4 px-4 py-10 sm:grid-cols-2 sm:px-6">
      <SocialPost
        size="compact"
        name="Tomás Ortega"
        handle="tortega"
        text="a thinking state that lists the actual steps instead of three bouncing dots. at last"
        date="2026-11-28T11:05:00Z"
        href="https://driftwood.example/tortega/status/8812"
        source="site"
      />
      <SocialPost
        size="compact"
        name="Aiko Tanaka"
        handle="aiko.draws"
        avatar="/demo/avatars/aiko-tanaka.svg"
        verified
        text="Our planning wall after a single afternoon. None of it is a mockup."
        media={[{ src: "/demo/workspace/notebook-flatlay.webp", alt: "A notebook open on a desk, covered in sticky notes and sketches of screens", width: 1200, height: 800 }]}
        date="2026-11-18T08:30:00Z"
        href="https://murmur.example/@aiko.draws/posts/46102"
        source="site"
      />
    </div>
  );
}
