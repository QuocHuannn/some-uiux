"use client";
/** @registry name="link-preview" type="ui" title="Link Preview" description="A link shown as a card: the page's picture, site, title and a line of description, opening in a new tab. A compact row for lists, a skeleton while the details load, and the site's initial when there is no icon or picture." */
// Adapted from assistant-ui/tool-ui (MIT, © 2025 AgentbaseAI Inc.) apps/www/components/tool-ui/link-preview/link-preview.tsx @49a8702,
// and assistant-ui/assistant-ui (MIT, © 2026 AgentbaseAI Inc.) packages/ui/src/components/react/assistant-ui/elements/link-preview.tsx @37792a4.

import { useId, useState } from "react";
import { safeHref } from "@/lib/some-uiux/safe-href";
import { cn, focusRing } from "@/lib/some-uiux/utils";

export interface LinkPreviewProps {
  href: string;
  title?: string;
  description?: string;
  /** The page's preview picture. */
  image?: string;
  imageAlt?: string;
  /** Default: the host of `href`, without "www.". */
  siteName?: string;
  /** A small site icon. Without one, or when it fails, the site's initial. */
  favicon?: string;
  /** "card": picture on top. "compact": a row with a small picture, for lists. Default "card". */
  layout?: "card" | "compact";
  /** The details are still loading: a skeleton in the final shape. */
  loading?: boolean;
  /** CSS aspect ratio of the picture in the card layout. Default "1.91 / 1", the common preview shape. */
  imageRatio?: string;
  className?: string;
}

/** The host of a URL without "www.", or "" when it does not parse. */
export function hostOf(href: string): string {
  try {
    return new URL(href).hostname.replace(/^www\./, "");
  } catch {
    return "";
  }
}

function SiteMark({ site, favicon }: { site: string; favicon?: string }) {
  const [broken, setBroken] = useState(false);
  if (favicon && !broken)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={favicon} alt="" onError={() => setBroken(true)} className="size-4 shrink-0 rounded-[4px] object-cover" />;
  return (
    <span aria-hidden="true" className="grid size-4 shrink-0 place-items-center rounded-[4px] bg-muted text-[9.5px] leading-none font-semibold text-muted-foreground">
      {(site[0] ?? "?").toUpperCase()}
    </span>
  );
}

/**
 * A link as a card. The whole card is one link (a single Tab stop) that opens in a new tab and says so; its name is
 * the title and the site. Links pass through safeHref, so a javascript: or data: URL renders as plain text with no
 * link. A picture that fails to load is dropped and the card closes up; a missing icon becomes the site's initial.
 */
export function LinkPreview({ href, title, description, image, imageAlt, siteName, favicon, layout = "card", loading = false, imageRatio = "1.91 / 1", className }: LinkPreviewProps) {
  const uid = useId();
  const [brokenImage, setBrokenImage] = useState<string | undefined>();
  const url = safeHref(href);
  const host = hostOf(href);
  const site = siteName ?? host;
  const label = title || host || href;
  const showImage = !!image && brokenImage !== image;
  const compact = layout === "compact";

  if (loading)
    return (
      <div role="status" aria-label="Loading link preview" data-slot="link-preview" data-layout={layout} className={cn("flex w-full max-w-sm overflow-hidden rounded-2xl border bg-card", compact ? "items-center gap-3 p-3" : "flex-col", className)}>
        <span aria-hidden="true" style={compact ? undefined : { aspectRatio: imageRatio }} className={cn("shrink-0 bg-muted motion-safe:animate-pulse", compact ? "size-14 rounded-lg" : "w-full")} />
        <span aria-hidden="true" className={cn("flex min-w-0 flex-1 flex-col gap-2", !compact && "p-3")}>
          <span className="h-3 w-24 rounded-full bg-muted motion-safe:animate-pulse" />
          <span className="h-3.5 w-4/5 rounded-full bg-muted motion-safe:animate-pulse" />
          <span className="h-3 w-3/5 rounded-full bg-muted motion-safe:animate-pulse" />
        </span>
      </div>
    );

  const body = (
    <>
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt={imageAlt ?? ""}
          onError={() => setBrokenImage(image)}
          style={compact ? undefined : { aspectRatio: imageRatio }}
          className={cn("shrink-0 bg-muted object-cover", compact ? "size-14 rounded-lg border" : "w-full border-b")}
        />
      ) : compact ? (
        // Keeps a list of compact rows aligned when one has no picture.
        <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-lg border bg-muted text-[17px] font-semibold text-muted-foreground">
          {(site[0] ?? "?").toUpperCase()}
        </span>
      ) : null}
      <span className={cn("flex min-w-0 flex-1 flex-col gap-1", !compact && "p-3")}>
        {site ? (
          <span className="flex min-w-0 items-center gap-1.5 text-[12px] text-muted-foreground">
            <SiteMark site={site} favicon={favicon} />
            <span className="truncate">{site}</span>
          </span>
        ) : null}
        <span className="line-clamp-2 text-[13.5px] leading-snug font-medium break-words text-foreground">{label}</span>
        {description ? <span id={`${uid}-d`} className={cn("text-[12.5px] leading-snug break-words text-muted-foreground", compact ? "line-clamp-1" : "line-clamp-2")}>{description}</span> : null}
      </span>
    </>
  );
  const shell = cn(
    "flex w-full max-w-sm overflow-hidden rounded-2xl border bg-card text-left text-card-foreground",
    compact ? "items-center gap-3 p-3" : "flex-col",
    className,
  );

  if (!url)
    return (
      <div data-slot="link-preview" data-layout={layout} className={shell}>
        {body}
      </div>
    );
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${label}${site && site !== label ? `, ${site}` : ""} (opens in a new tab)`}
      aria-describedby={description ? `${uid}-d` : undefined}
      data-slot="link-preview"
      data-layout={layout}
      className={cn(shell, "transition-[background-color,box-shadow] duration-(--su-dur-fast) ease-(--su-ease-out) hover:bg-muted/40 hover:shadow-xs", focusRing)}
    >
      {body}
    </a>
  );
}

export default LinkPreview;
