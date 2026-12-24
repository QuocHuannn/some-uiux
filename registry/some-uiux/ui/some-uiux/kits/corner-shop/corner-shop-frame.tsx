"use client";

import type { ReactNode } from "react";
import { FooterColumns } from "../../blocks/marketing/footer-columns";
import { SiteHeader } from "../../blocks/site/site-header";
import { CartFlyTarget } from "../../cart-fly/cart-fly";
import { FOOTER, NAME, NAV } from "./corner-shop-content";

export const BRAND = <span className="font-heading text-[18px] font-semibold tracking-[-0.01em]">{NAME}</span>;

/** Every section keeps the same distance to the next. */
export const SPACE = "py-12 sm:py-16";
export const SECTION = `mx-auto w-full max-w-6xl scroll-mt-16 px-4 sm:px-6 ${SPACE}`;

/** The teapot is cut out: it gets the ground of the other pictures, in both modes. */
export const PAPER = "[&_img]:bg-[#d9d3c9]";

export const pounds = (pence: number) => new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP", minimumFractionDigits: pence % 100 ? 2 : 0 }).format(pence / 100);

/** What every screen shares: the shop's bar with the basket in it, and the footer. Goes inside a CartFly; open your basket in `onBasket`. */
export function CornerShopFrame({ children, onBasket }: { children: ReactNode; onBasket?: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <SiteHeader brand={BRAND} brandLabel={NAME} nav={NAV} solid actions={<CartFlyTarget onClick={onBasket} />} />
      <main className="flex-1">{children}</main>
      <FooterColumns brand={BRAND} brandLabel={NAME} blurb="Lamps and teapots, from the corner with the blue door." columns={FOOTER} copyright={`© 2026 ${NAME}`} />
    </div>
  );
}
