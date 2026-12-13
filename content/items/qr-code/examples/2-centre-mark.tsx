"use client";

import { useState } from "react";
import { QRCode } from "@/components/ui/some-uiux/qr-code/qr-code";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Centre mark";

const VALUE = "https://someuiux.ventrarocket.vn/invite/7Q4K-29XD";

const spark = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.5l2.1 6.2 6.4 2.3-6.4 2.3L12 19.5l-2.1-6.2L3.5 11l6.4-2.3z" fill="currentColor" />
  </svg>
);

export default function CentreMarkExample() {
  const [markSize, setMarkSize] = useState("0.22");
  const size = Number(markSize);
  return (
    <div className="flex flex-wrap items-start justify-center gap-x-8 gap-y-5 py-6">
      <QRCode value={VALUE} mark="SU" markSize={size} size={180} caption="Monogram" label={`QR code with an SU monogram: ${VALUE}`} actions={["png", "svg"]} filename="invite-monogram" />
      <QRCode value={VALUE} mark={spark} markSize={size} size={180} caption="Icon" label={`QR code with an icon: ${VALUE}`} actions={["png", "svg"]} filename="invite-icon" />
      <QRCode
        value={VALUE}
        // eslint-disable-next-line @next/next/no-img-element
        mark={<img src="/demo/avatars/linh-tran.svg" alt="" className="rounded-full" />}
        markSize={size}
        size={180}
        caption="Image"
        label={`QR code with a profile photo: ${VALUE}`}
        actions={["png", "svg"]}
        filename="invite-photo"
      />
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Mark size">
            <SegmentedControl aria-label="Mark size" size="sm" value={markSize} onValueChange={setMarkSize} options={[{ value: "0.15", label: "Small" }, { value: "0.22", label: "Default" }, { value: "0.27", label: "Largest" }]} />
          </PanelRow>
        </PanelControls>
      </ExamplePanel>
    </div>
  );
}
