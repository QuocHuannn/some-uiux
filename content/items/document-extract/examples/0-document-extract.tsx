"use client";

import { useState } from "react";
import { DocumentExtract, totalMatchesRows } from "@/components/ui/some-uiux/document-extract/document-extract";
import { DOC, InvoicePage, SCHEMA, readInvoice } from "../demo";

export const title = "Document Extract";

const HINT = "Press Extract. Hover a value to see where it came from, hover the page to find its field. Review steps through the flagged ones.";

export default function DocumentExtractExample() {
  const [note, setNote] = useState(HINT);
  return (
    <>
      <DocumentExtract
        document={DOC}
        schema={SCHEMA}
        model="model-a"
        extract={(_doc, _schema, signal) => readInvoice(signal)}
        renderPage={() => <InvoicePage />}
        checks={totalMatchesRows("items", "total", "total")}
        onAccept={(record) => setNote(`onAccept: ${Object.keys(record).length} fields`)}
      />
      <p role="status" className="mt-3 text-[13px] text-muted-foreground">
        {note}
      </p>
    </>
  );
}
