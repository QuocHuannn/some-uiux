"use client";

import { ServerErrorPage } from "@/components/ui/some-uiux/blocks/error/error-pages";
import { ServerErrorArt } from "../art";

export const title = "500";
export const flush = true;

export default function ServerErrorExample() {
  return (
    <div className="bg-background">
    <ServerErrorPage
      fullHeight={false}
      className="py-[75px]"
      art={ServerErrorArt}
      onRetry={() => new Promise((r) => setTimeout(r, 900))}
      statusHref="#status"
      supportHref="#support"
      errorId="err_7f3k2q"
      home={{ href: "#home" }}
    />
    </div>
  );
}
