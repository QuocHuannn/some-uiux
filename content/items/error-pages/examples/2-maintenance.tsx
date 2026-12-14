"use client";

import { useEffect, useState } from "react";
import { MaintenancePage } from "@/components/ui/some-uiux/blocks/error/error-pages";
import { MaintenanceArt } from "../art";

export const title = "Maintenance";
export const flush = true;

export default function MaintenanceExample() {
  const [eta, setEta] = useState<number>();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- Date.now() is read after mount so the server render matches
  useEffect(() => setEta(Date.now() + 40 * 60_000), []);
  return (
    <div className="bg-background">
    <MaintenancePage
      fullHeight={false}
      art={MaintenanceArt}
      eta={eta}
      statusHref="#status"
      subscribe={{ onSubscribe: () => new Promise((r) => setTimeout(r, 700)), placeholder: "you@example.com", button: "Notify me" }}
    />
    </div>
  );
}
