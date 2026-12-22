"use client";

import { CertificateUnroll } from "@/components/ui/some-uiux/certificate-unroll/certificate-unroll";

export const title = "Certificate Unroll";

const Signed = ({ d }: { d: string }) => (
  <svg viewBox="0 0 120 40" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export default function CertificateUnrollExample() {
  return (
    <div className="mx-auto w-full max-w-[680px] py-6">
      <CertificateUnroll
        issuer="Harbour Street Print School"
        serial="LP2-0418"
        recipient="Maya Okafor"
        title="Letterpress, level two"
        body="Set, locked up and printed a sixteen-page booklet by hand, from 42 hours in the composing room and a final edition of thirty."
        date="11 December 2026"
        signatures={[
          { name: "Tomas Ortega", role: "Workshop lead", mark: <Signed d="M4 30c8-22 18-28 20-22s-12 26-8 26 12-18 18-18-4 14 2 14 8-12 14-12-2 12 4 12 10-10 16-10 0 8 8 8 14-6 34-10" /> },
        ]}
      />
    </div>
  );
}
