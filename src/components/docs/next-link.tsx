"use client";

import Link from "next/link";
import type { ComponentProps } from "react";

/** Next's Link as a client reference, so server pages can hand it to the docs blocks' `linkAs`. */
export function NextLink(props: ComponentProps<typeof Link>) {
  return <Link {...props} />;
}
