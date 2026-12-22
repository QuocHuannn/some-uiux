"use client";

import { useState, type CSSProperties } from "react";
import { CertificateUnroll } from "@/components/ui/some-uiux/certificate-unroll/certificate-unroll";
import { CopyButton } from "@/components/ui/some-uiux/copy-button/copy-button";

export const title = "Already open, with a long name";

export default function AlreadyOpenExample() {
  const [open, setOpen] = useState(true);
  return (
    <div className="mx-auto w-full max-w-[560px] py-6" style={{ "--su-accent": "oklch(0.48 0.09 200)" } as CSSProperties}>
      <CertificateUnroll
        open={open}
        onOpenChange={setOpen}
        issuer="Lagoon Swim Club"
        lead="The club records that"
        recipient="Bartholomew Achterberg-Nkemelu"
        title="swam the lagoon end to end, 3.8 km in 1:24:07"
        date="6 September 2026"
        signatures={[{ name: "Ana Costa", role: "Timekeeper" }]}
        seal="38"
        openLabel="Unroll it"
        actions={<CopyButton variant="ghost" value="Lagoon Swim Club, 6 September 2026: 3.8 km in 1:24:07" label="Copy the result" />}
      />
    </div>
  );
}
