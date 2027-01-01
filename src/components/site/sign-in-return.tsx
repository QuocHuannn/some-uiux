"use client";

import { useEffect, useEffectEvent } from "react";
import { takePlace } from "@/lib/auth/return";
import { useAuth } from "@/lib/auth/store";
import { toast } from "./toast";

/**
 * Back from signing in: the example and the tab somebody had chosen, the place on the page, and the sheet that was open. It
 * opens code that was asked for; it never copies, because a copy needs a press of its own.
 */
export function SignInReturn({ openPicks, openSearch }: { openPicks: () => void; openSearch: (query?: string) => void }) {
  const { status } = useAuth();
  const back = useEffectEvent(() => {
    const place = takePlace();
    if (!place) return;
    const press = (el: Element | null | undefined) => el instanceof HTMLElement && el.click();
    if (place.example) press(document.querySelectorAll('.site-choices[aria-label="Examples"] button')[place.example]);
    if (place.tab) press(document.getElementById(place.tab));
    // After the page has taken the example's height.
    requestAnimationFrame(() => {
      window.scrollTo({ top: place.y, behavior: "instant" });
      if (place.sheet === "picks") openPicks();
      else if (place.sheet === "search") openSearch(place.query);
      const code = place.copy && !place.sheet && place.tab === "take-code" && place.y < window.innerHeight;
      if (code) press(document.querySelector(".site-take-row [data-fill]"));
      toast(place.copy && !code ? "You are signed in. Press once more to copy." : "You are signed in.");
    });
  });
  useEffect(() => {
    if (status === "signed-in") back();
    // Came back without signing in: the note is of no use to a later sign-in.
    if (status === "signed-out") takePlace();
  }, [status]);
  return null;
}
