"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type ComponentProps } from "react";

/** How long a pointer or the focus rests on a link before its page is fetched, ms. */
const REST = 80;

/** The visitor asked the browser to save data (Chromium only: others do not say). */
const savesData = () => Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);

/**
 * The site's link. It prefetches a page on a sign of interest (a pointer, a finger or the keyboard focus resting on it),
 * not when it scrolls into view: a page here has dozens of links on screen, and prefetching them all downloads the item
 * page's script and a page of data each, most of it never used. Passing over a link, tabbing past it or scrolling with a
 * finger on it fetches nothing, and nothing is fetched ahead with data saving on. A client reference, so server pages can
 * hand it to the docs blocks' `linkAs`.
 */
export function NextLink({ onPointerEnter, onPointerLeave, onFocus, onBlur, ...props }: ComponentProps<typeof Link>) {
  const [near, setNear] = useState(false);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const rest = () => {
    if (near || savesData()) return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setNear(true), REST);
  };
  const leave = () => window.clearTimeout(timer.current);
  return (
    <Link
      prefetch={near ? null : false}
      {...props}
      onPointerEnter={(e) => {
        rest();
        onPointerEnter?.(e);
      }}
      onPointerLeave={(e) => {
        leave();
        onPointerLeave?.(e);
      }}
      onFocus={(e) => {
        rest();
        onFocus?.(e);
      }}
      onBlur={(e) => {
        leave();
        onBlur?.(e);
      }}
    />
  );
}
