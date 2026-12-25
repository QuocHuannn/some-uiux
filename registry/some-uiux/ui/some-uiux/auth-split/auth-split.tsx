/**
 * Adapted from shadcn-ui/ui (MIT, © 2023 shadcn) apps/v4/registry/new-york-v4/blocks/login-02 and login-04 @4057453,
 * and shadcnstore/shadcn-dashboard-landing-template (MIT, © 2025-2026 ShadcnStore) features/auth/auth-shell.tsx @89c1565.
 *
 * AuthSplit: a sign-in or sign-up screen split in two. One half holds the form (usually an AuthCard), the other a photo,
 * a customer quote, or both (the quote sits on a scrim at the bottom of the photo). "page" fills the screen; "card" puts
 * both halves in one card for a modal-like page. The halves split by the width the block gets (container queries), so it
 * behaves the same in a page, a preview or a dialog; below the split the side panel steps aside and the form stays.
 */
import type { ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

export interface AuthSplitMedia {
  /** The picture. Decorative by default (empty alt); pass `alt` when it carries meaning. */
  src: string;
  /** Swapped in under the `.dark` class. */
  srcDark?: string;
  alt?: string;
  /** CSS object-position, to keep the subject in view as the panel crops. Default "center". */
  position?: string;
  /**
   * A light, quiet picture such as an artwork made for the panel (with its own dark version): the quote is set in the
   * page's text colours on a soft wash of the page background instead of the black scrim. Default false.
   */
  calm?: boolean;
}

export interface AuthSplitQuote {
  quote: ReactNode;
  /** Who said it. */
  name: ReactNode;
  /** Their role and company. */
  role?: ReactNode;
  /** A small avatar, e.g. an <Avatar size="sm" />. */
  avatar?: ReactNode;
}

export interface AuthSplitProps {
  /** "page": two full-height halves. "card": both halves inside one card, centred. Default "page". */
  variant?: "page" | "card";
  /** Which side the panel takes from the split up. Default "end" (right in left-to-right text). */
  side?: "start" | "end";
  /** A photo that covers the panel. */
  media?: AuthSplitMedia;
  /** A customer quote: on a scrim over the photo, or set large on the muted panel without one. */
  quote?: AuthSplitQuote;
  /** Anything else for the panel (a Backgrounds block, a live product shot). Fills it, under the quote. */
  visual?: ReactNode;
  /** Your logo or wordmark, top-left of the form half ("page") or above the card ("card"). */
  logo?: ReactNode;
  /** Top-right of the form half ("page"), e.g. "Have an account? Sign in". */
  topRight?: ReactNode;
  /** Under the form: Terms, Privacy and Help links ("page"), or the legal line under the card ("card"). */
  footer?: ReactNode;
  /** The form. Pass `authSplitFormClass` to an AuthCard to drop its own card chrome. */
  children: ReactNode;
  /** Full viewport height with a <main> landmark (default), or the parent's height without one, e.g. inside a preview. */
  fill?: "screen" | "parent";
  className?: string;
}

/** Strips AuthCard's own border, padding and shadow, so the form sits flat on its half. */
export const authSplitFormClass = "max-w-[360px] rounded-none border-0 bg-transparent p-0 shadow-none sm:p-0";

const QuoteMark = ({ className }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M9.6 6C6.3 7.3 4 10.2 4 13.8 4 16.3 5.5 18 7.6 18c1.8 0 3.2-1.4 3.2-3.2 0-1.7-1.2-3-2.9-3.1.4-1.6 1.6-3 3.4-3.9L9.6 6Zm9 0c-3.3 1.3-5.6 4.2-5.6 7.8 0 2.5 1.5 4.2 3.6 4.2 1.8 0 3.2-1.4 3.2-3.2 0-1.7-1.2-3-2.9-3.1.4-1.6 1.6-3 3.4-3.9L18.6 6Z" />
  </svg>
);

/** The side panel: photo, visual and quote in layers. */
function SidePanel({ media, quote, visual, compact }: Pick<AuthSplitProps, "media" | "quote" | "visual"> & { compact?: boolean }) {
  const onPhoto = Boolean(media || visual);
  return (
    <div className="relative isolate flex size-full min-h-full flex-col justify-end overflow-hidden bg-muted">
      {media && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral; a Next app can pass an optimized URL */}
          <img
            src={media.src}
            alt={media.alt ?? ""}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: media.position }}
            className={cn("absolute inset-0 -z-10 size-full object-cover", media.srcDark && "dark:hidden")}
          />
          {media.srcDark && (
            // eslint-disable-next-line @next/next/no-img-element -- the kit is framework-neutral; a Next app can pass an optimized URL
            <img
              src={media.srcDark}
              alt={media.alt ?? ""}
              loading="lazy"
              decoding="async"
              style={{ objectPosition: media.position }}
              className="absolute inset-0 -z-10 hidden size-full object-cover dark:block"
            />
          )}
          {/* Without a dark picture, dim the light one so the panel does not glare next to a dark form. */}
          {!media.srcDark && <span aria-hidden="true" className="absolute inset-0 -z-10 hidden bg-black/25 dark:block" />}
        </>
      )}
      {visual && <div className="absolute inset-0 -z-10">{visual}</div>}
      {quote &&
        (media?.calm && !visual ? (
          // On a quiet artwork: a wash of the page background rising from the bottom and the page's own text colours,
          // so the quote reads like the form beside it, in light and dark.
          <figure className={cn("relative bg-linear-to-t from-background/90 via-background/70 to-transparent text-foreground", compact ? "px-6 pt-16 pb-6" : "px-8 pt-24 pb-8 @5xl:px-10 @5xl:pb-10")}>
            <blockquote className={cn("max-w-[30ch] text-pretty font-medium tracking-[-0.01em]", compact ? "text-[15px] leading-6" : "text-[17px] leading-7 @5xl:text-[19px] @5xl:leading-[30px]")}>
              {quote.quote}
            </blockquote>
            <figcaption className="mt-4 flex items-center gap-3 text-[13px]">
              {quote.avatar}
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{quote.name}</span>
                {quote.role && <span className="text-muted-foreground">{quote.role}</span>}
              </span>
            </figcaption>
          </figure>
        ) : onPhoto ? (
          // On a photo: white type on a scrim that fades up from the bottom edge, so it reads on any picture.
          <figure className={cn("relative bg-linear-to-t from-black/80 via-black/55 to-transparent text-white", compact ? "px-6 pt-20 pb-6" : "px-8 pt-28 pb-8 @5xl:px-10 @5xl:pb-10")}>
            <blockquote className={cn("text-pretty font-medium tracking-[-0.01em]", compact ? "text-[15px] leading-6" : "text-[17px] leading-7 @5xl:text-[19px] @5xl:leading-[30px]")}>
              {quote.quote}
            </blockquote>
            <figcaption className="mt-4 flex items-center gap-3 text-[13px]">
              {quote.avatar}
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{quote.name}</span>
                {quote.role && <span className="text-white/75">{quote.role}</span>}
              </span>
            </figcaption>
          </figure>
        ) : (
          // On the muted panel: the quote is the picture, set large and centred in the height.
          <figure className={cn("relative my-auto", compact ? "p-6" : "p-8 @5xl:p-12")}>
            <QuoteMark className="size-8 text-muted-foreground/60" />
            <blockquote className={cn("mt-4 text-balance font-semibold tracking-[-0.02em]", compact ? "text-[18px] leading-7" : "text-[22px] leading-8 @5xl:text-[26px] @5xl:leading-[36px]")}>
              {quote.quote}
            </blockquote>
            <figcaption className="mt-6 flex items-center gap-3 text-[13px]">
              {quote.avatar}
              <span className="flex min-w-0 flex-col">
                <span className="font-semibold">{quote.name}</span>
                {quote.role && <span className="text-muted-foreground">{quote.role}</span>}
              </span>
            </figcaption>
          </figure>
        ))}
    </div>
  );
}

export function AuthSplit({ variant = "page", side = "end", media, quote, visual, logo, topRight, footer, children, fill = "screen", className }: AuthSplitProps) {
  const height = fill === "screen" ? "min-h-dvh" : "min-h-full";
  // Embedded (fill="parent", e.g. a docs preview) it must not add a second <main> landmark to the page.
  const Main = fill === "screen" ? "main" : "div";
  const hasSide = Boolean(media || quote || visual);
  const start = side === "start";

  if (variant === "card") {
    return (
      <div className={cn("@container flex w-full flex-col items-center justify-center gap-6 bg-muted/40 px-4 py-10 text-foreground sm:px-6", height, className)}>
        {logo && <div className="flex justify-center">{logo}</div>}
        <Main
          className={cn(
            "grid w-full overflow-hidden rounded-2xl border bg-card text-card-foreground shadow-sm",
            hasSide ? "max-w-[880px] @2xl:grid-cols-2" : "max-w-[440px]",
          )}
        >
          <div className={cn("flex flex-col justify-center px-6 py-8 sm:px-10 sm:py-10", hasSide && start && "@2xl:order-last")}>
            <div className="mx-auto w-full max-w-[360px]">{children}</div>
          </div>
          {hasSide && (
            <div className={cn("relative hidden min-h-[480px] @2xl:block", start ? "@2xl:border-r" : "@2xl:border-l")}>
              <SidePanel media={media} quote={quote} visual={visual} compact />
            </div>
          )}
        </Main>
        {footer && <div className="max-w-[440px] text-balance text-center text-[12px] leading-relaxed text-muted-foreground">{footer}</div>}
      </div>
    );
  }

  // The outer box is the query container; the grid inside splits by its width (a container cannot query itself).
  return (
    <div className={cn("@container flex w-full flex-col bg-background text-foreground", height, className)}>
      <div
        className={cn(
          "grid flex-1",
          hasSide && (start ? "@2xl:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] @7xl:grid-cols-2" : "@2xl:grid-cols-[minmax(0,6fr)_minmax(0,5fr)] @7xl:grid-cols-2"),
        )}
      >
        <div className={cn("flex min-w-0 flex-col px-4 py-6 sm:px-8", hasSide && start && "@2xl:order-last")}>
          {(logo || topRight) && (
            <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-4 gap-y-2">
              <div>{logo}</div>
              {topRight && <div className="text-[13px] text-muted-foreground">{topRight}</div>}
            </div>
          )}
          <Main className="flex flex-1 flex-col items-center justify-center py-10">
            <div className="w-full max-w-[360px]">{children}</div>
          </Main>
          {footer && <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">{footer}</footer>}
        </div>
        {hasSide && (
          <aside aria-label={quote ? "Customer story" : undefined} aria-hidden={quote ? undefined : true} className={cn("relative hidden @2xl:block", start ? "border-r" : "border-l")}>
            <SidePanel media={media} quote={quote} visual={visual} />
          </aside>
        )}
      </div>
    </div>
  );
}
