"use client";

import { useEffect, useState } from "react";
import { InvoiceEditorTemplate } from "@/components/ui/some-uiux/blocks/templates/invoice-editor/invoice-editor";

export const title = "A paid invoice";
export const flush = true;

const HEIGHT = "h-[var(--su-full-h,var(--su-showcase-h,720px))]";

/**
 * The template's breakpoints are media queries, so the docs card shows it in its own frame (this same example, opened on a paid invoice,
 * at /preview/template-invoice-editor/1), where the viewport is the card's width, like a real narrow window.
 */
export default function Example() {
  const [where, setWhere] = useState<"frame" | "page" | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the frame check needs the browser
    setWhere(window.self !== window.top ? "frame" : "page");
    const root = document.documentElement;
    const read = () => setTheme(root.classList.contains("dark") ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(root, { attributes: true, attributeFilter: ["class"] });
    return () => mo.disconnect();
  }, []);

  if (where === "frame") {
    return (
      <div className={HEIGHT}>
        <InvoiceEditorTemplate layout="fill" embedded labelPrefix="Preview" defaultView="paid" defaultInvoice="bml-0237" />
      </div>
    );
  }
  return (
    <div className={HEIGHT}>
      {where === "page" && <iframe title="Invoice Editor, paid invoice preview" src={`/preview/template-invoice-editor/1?theme=${theme}`} className="block size-full border-0 bg-background" />}
    </div>
  );
}
