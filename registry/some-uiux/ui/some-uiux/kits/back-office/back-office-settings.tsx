"use client";

import { useState } from "react";
import { SettingsLayout, SettingsRow, SettingsSection } from "../../blocks/settings/settings-layout";
import { Button } from "../../button";
import { Input } from "../../input";
import { ToggleLever } from "../../toggle-lever/toggle-lever";
import { LEVERS, LIMITS, SETTINGS } from "./back-office-content";
import { BackOfficeFrame } from "./back-office-frame";

/** The settings: plain fields for the limits, and a lever for each thing that stops the site. */
export function BackOfficeSettings() {
  const [section, setSection] = useState("alarms");
  return (
    <BackOfficeFrame active="settings">
      <SettingsLayout title="Settings" description="They apply to the whole site and are logged with your name." sections={SETTINGS} active={section} onActiveChange={setSection} actions={<Button>Save changes</Button>}>
        <SettingsSection id="limits" title="When a lamp comes on" description="The same limits hold for every room and dock.">
          <div className="divide-y">
            {LIMITS.map((l) => (
              <SettingsRow key={l.id} label={l.label} description={l.hint} htmlFor={l.id} className="grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
                <Input id={l.id} defaultValue={l.value} suffix={l.unit} inputMode="numeric" className="w-28" />
              </SettingsRow>
            ))}
          </div>
        </SettingsSection>
        <SettingsSection id="levers" title="What runs now" description="A lever acts at once, without Save.">
          <div className="flex flex-col divide-y">
            {LEVERS.map((l) => (
              <ToggleLever key={l.id} defaultChecked={l.on} label={l.label} description={l.description} lamp="amber" className="py-3.5 first:pt-0 last:pb-0" />
            ))}
          </div>
        </SettingsSection>
      </SettingsLayout>
    </BackOfficeFrame>
  );
}
