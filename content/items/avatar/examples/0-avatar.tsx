"use client";

import type { ReactNode } from "react";
import { Avatar, AvatarGroup, AvatarLabel } from "@/components/ui/some-uiux/avatar";

export const title = "Avatar";
export const flush = true;

/** A coloured letter tile standing in for a product logo (the demo products are invented). */
const Mark = ({ letter, bg }: { letter: string; bg: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect width="24" height="24" rx="6" fill={bg} />
    <text x="12" y="16.5" textAnchor="middle" fontSize="13" fontWeight="600" fill="#fff" fontFamily="inherit">{letter}</text>
  </svg>
);
const ATLAS = <Mark letter="A" bg="#4f46e5" />;
const LUMEN = <Mark letter="L" bg="#0f766e" />;
const NOVA = <Mark letter="N" bg="#18181b" />;
const HUDDLE = <Mark letter="H" bg="#7c3aed" />;
const PAGEBOOK = <Mark letter="P" bg="#334155" />;

const PHOTO = {
  blue: "/demo/avatars/ana-costa.svg",
  green: "/demo/avatars/lena-fischer.svg",
  amber: "/demo/avatars/sana-whitfield.svg",
  red: "/demo/avatars/maya-okafor.svg",
  sketch: "/demo/avatars/leo-duarte.svg",
};

function Section({ label, gap = "gap-2.5", children }: { label: string; gap?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col items-center gap-3">
      <h3 className="text-[12.5px] leading-5 font-normal text-muted-foreground">{label}</h3>
      <div className={`flex flex-wrap items-center justify-center ${gap}`}>{children}</div>
    </section>
  );
}

export default function AvatarExample() {
  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 pt-[38px] pb-[38px]">
      <Section label="Logo, initials, colour">
        <Avatar label="Research agent" size="lg" shape="circle" icon={ATLAS} />
        <Avatar label="Huddle" size="lg" shape="circle" icon={HUDDLE} />
        <Avatar label="Noor Haddad" size="lg" shape="circle" src={PHOTO.sketch} />
        <Avatar label="Ops Review" initials="OR" size="lg" shape="circle" hue="#4f46e5" />
        <Avatar label="" size="lg" shape="circle" />
      </Section>

      <Section label="Sizes: xs, sm, md, lg, xl, 2xl">
        <div className="flex items-end gap-2.5">
          {(["xs", "sm", "md", "lg", "xl", "2xl"] as const).map((s) => (
            <Avatar key={s} label="Noor Haddad" size={s} shape="circle" src={PHOTO.amber} status="online" />
          ))}
        </div>
      </Section>

      <Section label="Status, badge, verified, broken photo → initials">
        <Avatar label="Noor Haddad" size="xl" shape="circle" src={PHOTO.blue} status="online" />
        <Avatar label="Tessa Lund" size="xl" shape="circle" src={PHOTO.green} status="busy" />
        <Avatar label="Owen Park" size="xl" shape="circle" src={PHOTO.amber} status="away" />
        {/* A data: URL that does not decode as an image: it fails like a broken photo without a network request. */}
        <Avatar label="Fatima Aziz" size="xl" shape="circle" src="data:image/png;base64,AAAA" status="offline" />
        <Avatar label="Research agent" size="xl" shape="circle" icon={ATLAS} status="online" badge={HUDDLE} />
        <Avatar label="Mia Lee" size="xl" shape="circle" verified />
      </Section>

      <Section label="Avatar with label" gap="gap-[25px]">
        <AvatarLabel label="Noor Haddad" description="noor@acme.dev" size="sm" shape="circle" src={PHOTO.blue} status="online" />
        <AvatarLabel label="Noor Haddad" description="noor@acme.dev" shape="circle" src={PHOTO.blue} status="online" />
        <AvatarLabel label="Research agent" description="Atlas Max 5 · 12 tool calls" size="lg" shape="circle" icon={ATLAS} badge={PAGEBOOK} />
      </Section>

      <Section label="Group: overflow with names on hover, add button" gap="gap-[33px]">
        <AvatarGroup max={4} size="sm" label="Reviewers" onAdd={() => {}}>
          <Avatar label="Noor Haddad" src={PHOTO.blue} />
          <Avatar label="Tessa Lund" src={PHOTO.amber} />
          <Avatar label="Owen Park" src={PHOTO.green} />
          <Avatar label="Priya Raman" />
          <Avatar label="Leo Duarte" />
          <Avatar label="Mia Lee" />
          <Avatar label="Sam Ortiz" />
        </AvatarGroup>
        <AvatarGroup max={3} size="lg" label="Team">
          <Avatar label="Noor Haddad" src={PHOTO.blue} />
          <Avatar label="Tessa Lund" src={PHOTO.amber} />
          <Avatar label="Owen Park" src={PHOTO.green} />
          <Avatar label="Priya Raman" />
          <Avatar label="Leo Duarte" />
          <Avatar label="Mia Lee" />
          <Avatar label="Sam Ortiz" />
        </AvatarGroup>
        <AvatarGroup decorative size="md">
          <Avatar label="Lumen" icon={LUMEN} />
          <Avatar label="Atlas" icon={ATLAS} />
          <Avatar label="Nova" icon={NOVA} />
        </AvatarGroup>
      </Section>
    </div>
  );
}
