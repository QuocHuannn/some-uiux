"use client";
/** @registry name="auth-page" type="block" title="Auth page" description="The page around the auth card: centered, split with a brand panel that takes any background, or immersive with a frosted card over a full-bleed photo." deps="auth-card" */
/**
 * AuthPage: the page around an AuthCard (or any form). "centered": logo, the card, links underneath.
 * "split": a brand panel on the left (headline, points, a background slot) and the form on the right; the
 * panel hides below lg so phones get the centered page. "immersive": a photo (or a drawn dusk scene) fills the
 * page under a frosted card, with the logo, top-right link and footer set in white on soft scrims.
 */
import { useId, type ReactNode } from "react";
import { cn } from "@/lib/some-uiux/utils";

/** A photo for the immersive page. Decorative unless you pass alt. */
export interface AuthPagePhoto {
  src: string;
  /** Swapped in under the `.dark` class; without it the light photo is dimmed a little more in dark mode. */
  srcDark?: string;
  alt?: string;
  /** CSS object-position, to keep the subject in view as the page crops. Default "center". */
  position?: string;
}

/**
 * Pass to the AuthCard on an immersive page: a translucent card with a backdrop blur, a light hairline and a deep
 * shadow, falling back to the solid card colour where backdrop-filter is missing.
 */
export const authGlassClass =
  "border-white/30 bg-card/85 shadow-[0_24px_64px_-16px_rgb(0_0_0/0.45)] backdrop-blur-xl backdrop-saturate-150 supports-[not(backdrop-filter:blur(1px))]:bg-card dark:border-white/10 dark:bg-card/80";

/** The default immersive backdrop: hills under a dusk sky, drawn in SVG so the page needs no image. */
export function DuskScene({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={cn("size-full", className)}>
      <defs>
        <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1c2440" />
          <stop offset="0.45" stopColor="#4d4870" />
          <stop offset="0.72" stopColor="#b9798a" />
          <stop offset="0.86" stopColor="#efb58a" />
        </linearGradient>
        <radialGradient id={`${id}-sun`} cx="0.62" cy="0.7" r="0.42">
          <stop offset="0" stopColor="#ffe1b8" stopOpacity="0.85" />
          <stop offset="1" stopColor="#ffe1b8" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="1440" height="900" fill={`url(#${id}-sky)`} />
      <rect width="1440" height="900" fill={`url(#${id}-sun)`} />
      <path d="M0 610 C 180 560 300 520 470 560 S 760 610 900 548 S 1220 500 1440 560 V900 H0Z" fill="#6c5c7f" />
      <path d="M0 668 C 160 630 330 600 520 640 S 860 700 1040 640 S 1300 610 1440 650 V900 H0Z" fill="#45405f" />
      <path d="M0 730 C 220 690 380 700 560 735 S 900 770 1120 720 S 1360 700 1440 720 V900 H0Z" fill="#2c2b45" />
      <path d="M0 800 C 260 770 520 790 760 812 S 1180 820 1440 790 V900 H0Z" fill="#191a2c" />
    </svg>
  );
}

export interface AuthPageAside {
  eyebrow?: ReactNode;
  headline: ReactNode;
  description?: ReactNode;
  /** Short points with an optional icon each, e.g. what the product does. Keep them factual. */
  points?: { icon?: ReactNode; text: ReactNode }[];
  /** Behind the panel content, e.g. a Backgrounds block. Gets `absolute inset-0`. */
  background?: ReactNode;
  /** Pinned to the bottom of the panel: a legal line, a status link. */
  bottom?: ReactNode;
}

export interface AuthPageProps {
  variant?: "centered" | "split" | "immersive";
  /** Your logo or wordmark. In split, it sits on the panel (and above the form on small screens). */
  logo?: ReactNode;
  /** Top-right of the form side, e.g. "Have an account? Sign in". */
  topRight?: ReactNode;
  /** The card or form. */
  children: ReactNode;
  /** Under the form: Terms, Privacy, Help links. */
  footer?: ReactNode;
  /** Split only. */
  aside?: AuthPageAside;
  /** Immersive only: a photo, or any node (a Backgrounds block). Default: a drawn dusk scene. Pass `authGlassClass` to the card. */
  backdrop?: AuthPagePhoto | ReactNode;
  /** Full viewport height with a <main> landmark (default), or the parent's height without one, e.g. inside a preview. */
  fill?: "screen" | "parent";
  className?: string;
}

const isPhoto = (b: AuthPageProps["backdrop"]): b is AuthPagePhoto => typeof b === "object" && b !== null && "src" in b && typeof (b as AuthPagePhoto).src === "string";

export function AuthPage({ variant = "centered", logo, topRight, children, footer, aside, backdrop, fill = "screen", className }: AuthPageProps) {
  const height = fill === "screen" ? "min-h-dvh" : "min-h-full";
  // Embedded (fill="parent", e.g. a docs preview) it must not add a second <main> landmark to the page.
  const Main = fill === "screen" ? "main" : "div";

  if (variant === "immersive") {
    const photo = isPhoto(backdrop) ? backdrop : null;
    // Anything that is not a photo is a node to render as it is.
    const scene = photo ? null : (backdrop as ReactNode);
    return (
      <div className={cn("relative isolate flex w-full flex-col overflow-hidden bg-[#191a2c] text-foreground", height, className)}>
        <div className="absolute inset-0 -z-10">
          {photo ? (
            <>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.src} alt={photo.alt ?? ""} decoding="async" className={cn("size-full object-cover", photo.srcDark && "dark:hidden", !photo.srcDark && "dark:brightness-[0.8]")} style={{ objectPosition: photo.position }} />
              {photo.srcDark && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo.srcDark} alt="" decoding="async" className="hidden size-full object-cover dark:block" style={{ objectPosition: photo.position }} />
              )}
            </>
          ) : scene !== undefined && scene !== null ? (
            scene
          ) : (
            <DuskScene />
          )}
          {/* Scrims keep the white top row and footer readable on any photo. */}
          <div className="absolute inset-x-0 top-0 h-28 bg-linear-to-b from-black/45 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-black/50 to-transparent" />
        </div>
        <div className="relative flex flex-1 flex-col px-4 py-5 sm:px-8 sm:py-6">
          {(logo || topRight) && (
            <div className="flex min-h-8 items-center justify-between gap-3 text-white [text-shadow:0_1px_2px_rgb(0_0_0/0.35)]">
              <div>{logo}</div>
              {topRight && <div className="text-[13px] text-white/90">{topRight}</div>}
            </div>
          )}
          <Main className="flex flex-1 flex-col items-center justify-center py-8">{children}</Main>
          {footer && <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] text-white/85 [text-shadow:0_1px_2px_rgb(0_0_0/0.35)]">{footer}</footer>}
        </div>
      </div>
    );
  }
  const form = (
    <div className="relative flex flex-1 flex-col px-4 py-6 sm:px-8">
      {/* The top row only when there's something in it (a site header may already carry the logo). */}
      {(logo || topRight) && (
        <div className={cn("flex min-h-8 items-center gap-3", variant === "split" ? "justify-between lg:justify-end" : "justify-between")}>
          <div className={cn(variant === "split" && "lg:hidden")}>{logo}</div>
          {topRight && <div className="text-[13px] text-muted-foreground">{topRight}</div>}
        </div>
      )}
      <Main className="flex flex-1 flex-col items-center justify-center py-8">{children}</Main>
      {footer && <footer className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[12px] text-muted-foreground">{footer}</footer>}
    </div>
  );

  if (variant === "centered" || !aside) return <div className={cn("flex w-full flex-col bg-background text-foreground", height, className)}>{form}</div>;

  return (
    <div className={cn("grid w-full bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]", height, className)}>
      <aside className="relative hidden overflow-hidden border-r bg-muted/40 lg:flex lg:flex-col">
        {aside.background && <div className="pointer-events-none absolute inset-0">{aside.background}</div>}
        <div className="relative flex flex-1 flex-col p-10">
          <div>{logo}</div>
          <div className="my-auto max-w-[440px] py-10">
            {aside.eyebrow && <p className="text-[12.5px] font-medium text-muted-foreground">{aside.eyebrow}</p>}
            <h2 className="mt-2 text-[28px] leading-[1.15] font-semibold tracking-[-0.02em] text-balance">{aside.headline}</h2>
            {aside.description && <p className="mt-3 text-[14px] leading-relaxed text-muted-foreground">{aside.description}</p>}
            {aside.points && aside.points.length > 0 && (
              <ul className="mt-7 grid gap-3.5">
                {aside.points.map((p, i) => (
                  <li key={i} className="flex gap-3 text-[14px] leading-snug">
                    <span aria-hidden="true" className="mt-0.5 grid size-5 shrink-0 place-items-center text-muted-foreground [&_svg]:size-4">
                      {p.icon ?? (
                        <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                          <path d="m3.5 8.5 3 3 6-7" />
                        </svg>
                      )}
                    </span>
                    <span>{p.text}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {aside.bottom && <div className="text-[12px] text-muted-foreground">{aside.bottom}</div>}
        </div>
      </aside>
      {form}
    </div>
  );
}
