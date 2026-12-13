"use client";

import { useRef } from "react";
import { DocumentExtract, totalMatchesRows } from "@/components/ui/some-uiux/document-extract/document-extract";
import { DOC, InvoicePage, SCHEMA, readInvoice } from "../demo";

export const title = "Error and retry";

export default function ErrorAndRetry() {
  const runs = useRef(0);
  return (
    <>
      <DocumentExtract
        document={DOC}
        schema={SCHEMA}
        model="model-a"
        // The first run fails after five values; every later run finishes.
        extract={(_doc, _schema, signal) => readInvoice(signal, runs.current++ === 0 ? 5 : undefined)}
        renderPage={() => <InvoicePage />}
        checks={totalMatchesRows("items", "total", "total")}
      />
      <p className="mt-3 text-[13px] text-muted-foreground">The first run fails after five values. Retry starts again and finishes. Esc stops a run at any time.</p>
    </>
  );
}
