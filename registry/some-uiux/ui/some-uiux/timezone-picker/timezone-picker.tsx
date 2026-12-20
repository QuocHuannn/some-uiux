"use client";
/** @registry name="timezone-picker" type="ui" title="Timezone Picker" description="Pick an IANA time zone by city, region, UTC offset (+7, GMT-5, +05:45) or zone name (Pacific Time), with offsets read for today's daylight saving, each zone's current time and your device's zone pinned on top. Built on the kit Combobox, so it opens as a bottom sheet on phones. Intl only, no tz data shipped." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/timezone-picker.tsx @e12e427: offsets read at open time, current time per zone, renamed zones. Rebuilt on the kit Combobox with search by offset and zone name, region groups and the device zone. */

/**
 * TimezonePicker: one IANA zone id as its value ("Asia/Ho_Chi_Minh"). Every zone comes from
 * `Intl.supportedValuesOf("timeZone")`, under current names (Asia/Saigon is offered and stored as Asia/Ho_Chi_Minh).
 * Offsets are read for the current moment, so New York shows UTC−04:00 in July and UTC−05:00 in January; the list
 * refreshes once a minute while it is on screen. Search matches the city, the region, the offset written any common
 * way (+7, +07:00, UTC+7, GMT+7, -3:30) and the zone's long and short names ("Indochina Time", "PST").
 */

import { useEffect, useMemo, useState } from "react";
import { Combobox, type ComboboxOption } from "../combobox";
import { currentZoneName, deviceTimeZone, formatOffset, isValidTimeZone, listTimeZoneIds, offsetAt, zonedFormat } from "./zoned-time";

export { currentZoneName, deviceTimeZone, formatOffset, isValidTimeZone, listTimeZoneIds, offsetAt, resolveWall, wallAt, zonedFormat } from "./zoned-time";
export type { ResolvedWall, Wall } from "./zoned-time";

export interface TimeZoneOption {
  value: string;
  /** City part, underscores as spaces: "Ho Chi Minh". */
  city: string;
  /** Region path: "Asia", "America / Indiana". Empty for UTC. */
  region: string;
  /** Minutes ahead of UTC at the reference instant. */
  offset: number;
  /** "UTC+07:00" (zero offset reads "UTC+00:00"). */
  offsetLabel: string;
}

/** City and region of a zone id: "America/Argentina/Buenos_Aires" → Buenos Aires, America / Argentina. */
export function splitZone(zone: string): { city: string; region: string } {
  const parts = zone.split("/");
  const city = (parts.pop() ?? zone).replace(/_/g, " ");
  return { city: parts.length ? city : zone.replace(/_/g, " "), region: parts.join(" / ").replace(/_/g, " ") };
}

const offsetText = (minutes: number) => (minutes === 0 ? "UTC+00:00" : formatOffset(minutes));

/** Whether times read on a 12-hour clock: `hourCycle` when given, else the locale's habit. */
export function usesTwelveHours(locale?: string, hourCycle?: 12 | 24): boolean {
  if (hourCycle) return hourCycle === 12;
  const cycle = zonedFormat("UTC", { hour: "numeric" }, locale).resolvedOptions().hourCycle;
  return cycle === "h12" || cycle === "h11";
}

/** Every way people write an offset, for search: "+7 +07 +07:00 +0700 utc+7 gmt+7". */
export function offsetKeywords(minutes: number): string {
  const sign = minutes < 0 ? "-" : "+";
  const a = Math.abs(minutes);
  const h = Math.floor(a / 60);
  const m = a % 60;
  const hh = String(h).padStart(2, "0");
  const mm = String(m).padStart(2, "0");
  const short = m ? `${h}:${mm}` : `${h}`;
  const forms = [`${sign}${short}`, `${sign}${hh}:${mm}`, `${sign}${hh}${mm}`, `utc${sign}${short}`, `gmt${sign}${short}`, `utc${sign}${hh}:${mm}`];
  if (sign === "-") forms.push(...forms.map((f) => f.replace("-", "−")));
  return forms.join(" ");
}

/** The zones with offsets at instant `at`, sorted by offset then city. Unknown names are dropped. */
export function listTimeZones(at: number, ids: readonly string[] = listTimeZoneIds()): TimeZoneOption[] {
  return [...new Set(ids.map(currentZoneName))]
    .filter(isValidTimeZone)
    .map((value) => {
      const offset = offsetAt(at, value);
      return { value, ...splitZone(value), offset, offsetLabel: offsetText(offset) };
    })
    .sort((a, b) => a.offset - b.offset || a.city.localeCompare(b.city));
}

const nameCache = new Map<string, string>();
/**
 * The zone's names at `at`, its names in mid-January and mid-July of that year and its generic name ("Pacific Daylight
 * Time PDT Pacific Standard Time PST Pacific Time PT"), so PST still finds Los Angeles in July. Names of the other
 * season that are only an offset ("GMT+1" for London in summer) are left out, so they do not match a wrong offset.
 * Cached per zone, year and offset.
 */
function zoneNames(zone: string, at: number, offset: number): string {
  const year = new Date(at).getUTCFullYear();
  const key = `${zone}|${year}|${offset}`;
  let names = nameCache.get(key);
  if (names === undefined) {
    const found = new Set<string>();
    const read = (style: "long" | "short" | "longGeneric" | "shortGeneric", ms: number, offsetNames: boolean) => {
      const v = zonedFormat(zone, { timeZoneName: style }, "en-US").formatToParts(ms).find((p) => p.type === "timeZoneName")?.value;
      if (v && (offsetNames || !/^GMT[+\-−]/.test(v))) found.add(v);
    };
    for (const style of ["long", "short", "longGeneric", "shortGeneric"] as const) read(style, at, true);
    for (const ms of [Date.UTC(year, 0, 15), Date.UTC(year, 6, 15)]) {
      read("long", ms, false);
      read("short", ms, false);
    }
    names = [...found].join(" ");
    nameCache.set(key, names);
  }
  return names;
}

/** The current time, refreshed on the minute while the page is visible. Null until mounted (no clock during render). */
export function useMinute(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const t = Date.now();
      setNow(t);
      timer = setTimeout(tick, 60_000 - (t % 60_000) + 50);
    };
    const onVisible = () => {
      clearTimeout(timer);
      if (document.visibilityState === "visible") tick();
    };
    tick();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return now;
}

export interface TimezonePickerProps {
  /** IANA zone id. Old names are read under their current name. */
  value?: string;
  defaultValue?: string;
  /** Called with the current-name zone id. */
  onValueChange?: (zone: string) => void;
  /** Offer only these zones (any order). Default: every zone the browser knows. */
  timeZones?: readonly string[];
  /** "region" (default): grouped by the first part of the id. "offset": grouped by UTC offset. "none": one list. */
  groupBy?: "region" | "offset" | "none";
  /** Pin the device's zone in its own group at the top. Default true. */
  showDeviceZone?: boolean;
  /** Read offsets and times at this instant instead of now (a meeting date: offsets as they will be then). */
  at?: Date | number;
  /** Show each zone's time at the reference instant on its second line. Default true. */
  showTime?: boolean;
  /** 12 or 24-hour times on the second line. Default: from the locale. */
  hourCycle?: 12 | 24;
  locale?: string;
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  /** Where the list opens. Default "auto": a popover on desktop, a bottom sheet on phones and touch. */
  presentation?: "popover" | "dialog" | "auto";
  disabled?: boolean;
  invalid?: boolean;
  /** Id of the trigger, for a <label for> or FormField. */
  id?: string;
  /** Submits the zone id with a form. */
  name?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
}

const GlobeIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" aria-hidden="true">
    <circle cx="8" cy="8" r="6.25" />
    <path d="M1.9 8h12.2M8 1.75c1.7 1.8 2.5 3.9 2.5 6.25S9.7 12.45 8 14.25M8 1.75C6.3 3.55 5.5 5.65 5.5 8s.8 4.45 2.5 6.25" />
  </svg>
);

export function TimezonePicker({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  timeZones,
  groupBy = "region",
  showDeviceZone = true,
  at,
  showTime = true,
  hourCycle,
  locale,
  placeholder = "Choose a time zone",
  size,
  presentation = "auto",
  disabled,
  invalid,
  id,
  name,
  className,
  ...aria
}: TimezonePickerProps) {
  const [own, setOwn] = useState(() => currentZoneName(defaultValue));
  const raw = valueProp !== undefined ? currentZoneName(valueProp) : own;
  const value = raw && isValidTimeZone(raw) ? raw : "";
  const now = useMinute();
  const instant = at === undefined ? now : typeof at === "number" ? at : at.getTime();
  const [device, setDevice] = useState<string | null>(null);
  useEffect(() => {
    // The device zone is only known in the browser.
    const adopt = () => setDevice(deviceTimeZone());
    adopt();
  }, []);

  const options = useMemo<ComboboxOption[]>(() => {
    // Before mount there is no clock: offer the chosen zone by name only, so the trigger is not blank.
    if (instant === null) {
      if (!value) return [];
      const { city, region } = splitZone(value);
      return [{ value, label: city, description: region || undefined }];
    }
    const ids = timeZones ? [...timeZones, ...(value && !timeZones.map(currentZoneName).includes(value) ? [value] : [])] : listTimeZoneIds();
    const twelve = usesTwelveHours(locale, hourCycle);
    return listTimeZones(instant, ids).map((z) => {
      const clock = showTime ? zonedFormat(z.value, { hour: "numeric", minute: "2-digit", hourCycle: twelve ? "h12" : "h23" }, locale).format(instant) : "";
      const pinned = showDeviceZone && device === z.value;
      return {
        value: z.value,
        label: z.city,
        supportingText: z.offsetLabel,
        description: [z.region, clock].filter(Boolean).join(" · ") || undefined,
        keywords: `${z.value} ${z.region} ${offsetKeywords(z.offset)} ${zoneNames(z.value, instant, z.offset)}`,
        group: pinned ? "This device" : groupBy === "region" ? z.region.split(" / ")[0] || "Universal" : groupBy === "offset" ? z.offsetLabel : undefined,
      };
    });
  }, [instant, value, timeZones, locale, hourCycle, showTime, showDeviceZone, device, groupBy]);

  // The pinned group goes first; the others keep their offset order (Combobox groups in first-seen order).
  const ordered = useMemo(() => {
    const pinned = options.filter((o) => o.group === "This device");
    return pinned.length ? [...pinned, ...options.filter((o) => o.group !== "This device")] : options;
  }, [options]);

  return (
    <Combobox
      {...aria}
      options={ordered}
      value={value || null}
      onValueChange={(next) => {
        if (valueProp === undefined) setOwn(next);
        onValueChange?.(next);
      }}
      searchable
      placeholder={placeholder}
      emptyText="No zone matches. Try a city, a region or an offset like +7."
      icon={<GlobeIcon />}
      size={size}
      presentation={presentation}
      disabled={disabled}
      invalid={invalid}
      id={id}
      name={name}
      dialogTitle={aria["aria-label"] ?? "Time zone"}
      className={className}
      popupClassName="min-w-[min(320px,calc(100vw-16px))]"
    />
  );
}
