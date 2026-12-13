"use client";

import { QRCode } from "@/components/ui/some-uiux/qr-code/qr-code";

export const title = "QR Code";

export default function QRCodeExample() {
  return (
    <div className="flex justify-center py-6">
      <QRCode value="https://someuiux.ventrarocket.vn/docs/qr-code" caption="Scan to open this page on your phone" actions={["copy"]} />
    </div>
  );
}
