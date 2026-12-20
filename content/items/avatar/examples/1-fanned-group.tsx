"use client";

import { Avatar, AvatarGroup } from "@/components/ui/some-uiux/avatar";

export const title = "Fanned group";

export default function FannedGroupExample() {
  return (
    <div className="mx-auto grid w-full max-w-xl gap-6 px-4 py-10">
      <section aria-labelledby="av-fan-a" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3.5">
        <div className="min-w-0">
          <h3 id="av-fan-a" className="text-[13.5px] font-medium">
            Harbour redesign
          </h3>
          <p className="text-[12.5px] text-muted-foreground">Point at a face, or Tab through, to see who is on it.</p>
        </div>
        <AvatarGroup fan tooltips size="lg" label="Harbour redesign team">
          <Avatar label="Ines Moreau" src="/demo/avatars/ana-costa.svg" />
          <Avatar label="Kofi Mensah" src="/demo/avatars/lena-fischer.svg" />
          <Avatar label="Yuki Tanabe" src="/demo/avatars/sana-whitfield.svg" />
          <Avatar label="Ravi Iyer" src="/demo/avatars/maya-okafor.svg" />
          <Avatar label="Clara Voss" src="/demo/avatars/leo-duarte.svg" />
        </AvatarGroup>
      </section>
      <section aria-labelledby="av-fan-b" className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card px-4 py-3.5">
        <div className="min-w-0">
          <h3 id="av-fan-b" className="text-[13.5px] font-medium">
            Weekly planning
          </h3>
          <p className="text-[12.5px] text-muted-foreground">Nine invited; the rest fold into +5.</p>
        </div>
        <AvatarGroup fan tooltips max={4} size="md" label="Weekly planning guests">
          <Avatar label="Tomás Rivera" src="/demo/avatars/leo-duarte.svg" />
          <Avatar label="Amara Diallo" />
          <Avatar label="Hana Kim" src="/demo/avatars/sana-whitfield.svg" />
          <Avatar label="Jonas Berg" />
          <Avatar label="Lucía Ortega" />
          <Avatar label="Samir Haddad" />
          <Avatar label="Mei Chen" />
          <Avatar label="Oskar Nilsson" />
          <Avatar label="Zainab Ali" />
        </AvatarGroup>
      </section>
    </div>
  );
}
