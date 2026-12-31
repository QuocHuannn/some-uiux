"use client";

import { NotFoundPage } from "@/components/ui/some-uiux/blocks/error/error-pages";
import { NotFoundTunnel } from "@/components/ui/some-uiux/blocks/error/not-found-tunnel";

export const title = "A tunnel home";
export const flush = true;

export default function NotFoundTunnelExample() {
  return (
    <div className="bg-background">
      <NotFoundPage
        fullHeight={false}
        className="py-10"
        // The demo stays on this page, so the picture starts over after you arrive.
        scene={<NotFoundTunnel href="#home" onHome={() => {}} />}
        title="This page is not on the map"
        description="The link may be old, or the page moved. Take the tunnel home, or search for it."
        search={{ onSearch: () => {}, placeholder: "Search the guides" }}
        home={{ href: "#home" }}
      />
    </div>
  );
}
