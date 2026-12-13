"use client";

import { DocumentExtract, totalMatchesRows } from "@/components/ui/some-uiux/document-extract/document-extract";
import { DOC, InvoicePage, SCHEMA, readInvoice } from "../demo";

export const title = "Your own viewer";

export default function YourOwnViewer() {
  return (
    <DocumentExtract
      document={DOC}
      schema={SCHEMA}
      model="model-a"
      extract={(_doc, _schema, signal) => readInvoice(signal)}
      checks={totalMatchesRows("items", "total", "total")}
      renderViewer={({ page, pages, overlay }) => (
        <figure className="m-0">
          <figcaption className="mb-2 flex items-center justify-between text-[13px] text-muted-foreground">
            <span>Scan viewer</span>
            <span className="tabular-nums">
              {page} / {pages}
            </span>
          </figcaption>
          <div className="relative mx-auto aspect-[0.77] w-full max-w-[34rem] overflow-hidden rounded-md border border-border bg-white">
            <div className="absolute inset-0 [container-type:inline-size]">
              <InvoicePage />
            </div>
            {overlay}
          </div>
        </figure>
      )}
    />
  );
}
