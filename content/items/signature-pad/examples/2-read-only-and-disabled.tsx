"use client";

import { SignaturePad, type SignatureStroke } from "@/components/ui/some-uiux/signature-pad/signature-pad";

export const title = "Read only, disabled and ink";

/** A made-up looping signature (a run of cursive loops and an underline), so the read-only pad has something to show. */
function sampleSignature(): SignatureStroke[] {
  const r = (v: number) => Math.round(v * 100) / 100;
  const loops: SignatureStroke["points"] = [];
  for (let i = 0; i <= 220; i++) {
    const t = i / 220;
    const phase = 2 * Math.PI * 5 * t;
    const x = 62 + 210 * t - 13 * Math.sin(phase);
    const y = 64 - 20 * Math.cos(phase) * (0.65 + 0.35 * Math.sin(Math.PI * t)) + 8 * t;
    loops.push([r(x), r(y), r(1.2 + 1.4 * Math.abs(Math.cos(phase / 2)))]);
  }
  const underline: SignatureStroke["points"] = [];
  for (let i = 0; i <= 40; i++) {
    const t = i / 40;
    underline.push([r(78 + 220 * t), r(96 - 10 * t + 6 * Math.sin(Math.PI * t)), r(2.4 - 1.6 * t)]);
  }
  return [{ points: loops }, { points: underline }];
}

const SIGNED = sampleSignature();

export default function ReadOnlyExample() {
  return (
    <div className="mx-auto grid w-full max-w-3xl gap-6 p-5 sm:grid-cols-2">
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Signed on 2 Dec (read only)</span>
        <SignaturePad label="Stored signature" defaultValue={SIGNED} readOnly allowTyped={false} height={120} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-[13px] font-medium">Waiting for the first signer (disabled)</span>
        <SignaturePad label="Second signature" disabled height={120} />
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <span className="text-[13px] font-medium">Accent ink, constant width, draw only</span>
        <SignaturePad label="Initials" color="var(--chart-1)" minWidth={2} maxWidth={2} allowTyped={false} height={120} />
      </div>
    </div>
  );
}
