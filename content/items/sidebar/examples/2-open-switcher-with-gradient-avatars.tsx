"use client";

import { useState } from "react";
import { SidebarSwitcher } from "@/components/ui/some-uiux/blocks/sidebar/sidebar";

export const title = "Open switcher with gradient avatars";
export const flush = true;

const ENVIRONMENTS = [
  { id: "eu-west", name: "eu-west", description: "162 agents · all clear", swatch: "radial-gradient(circle at 50% 110%, #15803d 0 38%, transparent 62%), linear-gradient(180deg, #a3e635, #65a30d)" },
  { id: "us-east", name: "us-east", description: "131 agents · all clear", swatch: "radial-gradient(circle at 75% 35%, #ff8a3d 0, rgba(255,138,61,0.9) 28%, transparent 62%), linear-gradient(200deg, #0c0c14 40%, #1d3f9e 100%)" },
  { id: "staging", name: "staging", description: "47 agents · 2 watching", swatch: "radial-gradient(circle at 40% 45%, #1a2c9a 0, #101e6e 45%, #070b24 100%)" },
];

export default function OpenSwitcherExample() {
  const [env, setEnv] = useState("eu-west");
  return (
    <div className="flex justify-center px-4 pt-[31px] pb-8">
      <SidebarSwitcher
        expanded
        className="w-[320px]"
        workspaces={ENVIRONMENTS}
        value={env}
        onChange={setEnv}
        onCreate={() => {}}
        createLabel="Connect an environment"
        label="Switch environment"
      />
    </div>
  );
}
