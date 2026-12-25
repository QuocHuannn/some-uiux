"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/lib/auth/store";
import { countSignUp, countVisit, visited } from "@/lib/hits";

/** Once in the root layout: remembers which page led to which, and counts a sign-up when a new account comes back. */
export function VisitTrail() {
  const path = usePathname();
  const { user } = useAuth();
  useEffect(() => visited(path), [path]);
  useEffect(() => {
    if (user) countSignUp(user);
  }, [user]);
  return null;
}

/** Counts a visit to the page it is on (anonymous, once a tab: src/lib/hits.ts). Draws nothing. */
export function CountVisit({ type, id }: { type: "item_view" | "kit_view" | "start_view"; /** The item's slug, or `kit-<id>`. */ id?: string }) {
  useEffect(() => countVisit(type, id), [type, id]);
  return null;
}
