"use client";
/** @registry name="locale-picker" type="ui" title="Locale Picker" description="Pick a BCP 47 locale by its own name (Deutsch, 日本語, العربية), by its name in your language or by its tag (pt-BR, zh_Hant). Each row reads the native name, the tag and the translated name; the browser's languages are pinned on top, and the choice hands back the text direction with it. Built on the kit Combobox, Intl only, no flags." */
/* Adapted from drift-ui/ui (MIT, © 2026 Gautam Anand) registry/default/ui/locale-picker.tsx @e12e427: a searchable list of locales by native and translated name. Rebuilt on the kit Combobox with the browser's languages pinned, sorting, direction in the change details, and no region flags (a flag names a country, not a language). */

import { useEffect, useMemo, useState } from "react";
import { Combobox, type ComboboxOption } from "../combobox";
import { DEFAULT_LOCALES, canonicalLocale, listLocales, localeInfo, localeKeywords, matchPreferred, type LocaleInfo } from "./locale-utils";

export { DEFAULT_LOCALES, canonicalLocale, listLocales, localeDirection, localeInfo, localeKeywords, matchPreferred } from "./locale-utils";
export type { LocaleInfo } from "./locale-utils";

export interface LocalePickerProps {
  /** A BCP 47 tag. "en_US" and "EN-us" are read as "en-US"; a malformed tag shows the placeholder. */
  value?: string;
  defaultValue?: string;
  /** Called with the canonical tag and its info (names, direction) so the app can set `lang` and `dir`. */
  onValueChange?: (tag: string, info: LocaleInfo) => void;
  /** The locales offered. Default: DEFAULT_LOCALES, 54 widely used locales. The current value is always offered. */
  locales?: readonly string[];
  /** Language of the second name on each row and of sorting. Default "en". */
  displayLocale?: string;
  /** "native" (default) sorts by each locale's own name; "given" keeps the order of `locales`. */
  sort?: "native" | "given";
  /** Pin the offered locales that match the browser's languages in a group on top. Default true. */
  showPreferred?: boolean;
  /** Header of the pinned group. Default "From your browser". */
  preferredLabel?: string;
  placeholder?: string;
  size?: "sm" | "md" | "lg";
  /** Where the list opens. Default "auto": a popover on desktop, a bottom sheet on phones and touch. */
  presentation?: "popover" | "dialog" | "auto";
  disabled?: boolean;
  invalid?: boolean;
  /** Id of the trigger, for a <label for> or FormField. */
  id?: string;
  /** Submits the canonical tag with a form. */
  name?: string;
  className?: string;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
}

/** Wraps text in a first-strong isolate (FSI … PDI). */
const isolate = (text: string) => `\u2068${text}\u2069`;

const LanguageIcon = () => (
  <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M2 3.5h6.5M5.25 2v1.5M3.25 3.5c.5 2.4 2 4.3 4.25 5.4M7.25 3.5c-.4 2.6-2 4.8-4.75 6.25" />
    <path d="M8.75 14l2.6-6.25L14 14M9.6 12h3.5" />
  </svg>
);

export function LocalePicker({
  value: valueProp,
  defaultValue = "",
  onValueChange,
  locales = DEFAULT_LOCALES,
  displayLocale = "en",
  sort = "native",
  showPreferred = true,
  preferredLabel = "From your browser",
  placeholder = "Choose a language",
  size,
  presentation = "auto",
  disabled,
  invalid,
  id,
  name,
  className,
  ...aria
}: LocalePickerProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = canonicalLocale(valueProp !== undefined ? valueProp : own) ?? "";
  // The browser's languages are only known after mount: nothing is pinned in the server render.
  const [browser, setBrowser] = useState<readonly string[]>([]);
  useEffect(() => {
    const read = () => setBrowser(navigator.languages?.length ? navigator.languages : [navigator.language]);
    read();
    window.addEventListener("languagechange", read);
    return () => window.removeEventListener("languagechange", read);
  }, []);

  const infos = useMemo(() => {
    const list = listLocales(locales, displayLocale, sort);
    if (value && !list.some((l) => l.tag === value)) {
      const extra = localeInfo(value, displayLocale);
      if (extra) list.push(extra);
    }
    return list;
  }, [locales, displayLocale, sort, value]);

  const options = useMemo<ComboboxOption[]>(() => {
    const pinned = showPreferred ? matchPreferred(infos.map((l) => l.tag), browser) : [];
    const toOption = (l: LocaleInfo, group?: string): ComboboxOption => ({
      value: l.tag,
      // First-strong isolates: each name keeps its own direction and brackets whatever the row's direction, so
      // "العربية (مصر)" reads right in an LTR page and "English (Canada)" in an RTL one.
      label: isolate(l.nativeName),
      supportingText: l.tag,
      description: l.hasNativeName && l.name.toLocaleLowerCase(displayLocale) !== l.nativeName.toLocaleLowerCase(l.tag) ? isolate(l.name) : undefined,
      keywords: `${l.name} ${localeKeywords(l, displayLocale)}`,
      group,
    });
    if (!pinned.length) return infos.map((l) => toOption(l));
    const byTag = new Map(infos.map((l) => [l.tag, l]));
    return [...pinned.map((t) => toOption(byTag.get(t)!, preferredLabel)), ...infos.filter((l) => !pinned.includes(l.tag)).map((l) => toOption(l, "All languages"))];
  }, [infos, browser, showPreferred, preferredLabel, displayLocale]);

  return (
    <Combobox
      {...aria}
      options={options}
      value={value || null}
      onValueChange={(next) => {
        const info = localeInfo(next, displayLocale);
        if (!info) return;
        if (valueProp === undefined) setOwn(info.tag);
        onValueChange?.(info.tag, info);
      }}
      searchable
      placeholder={placeholder}
      emptyText="No language matches. Try its own name, its English name or a tag like pt-BR."
      icon={<LanguageIcon />}
      size={size}
      presentation={presentation}
      disabled={disabled}
      invalid={invalid}
      id={id}
      name={name}
      dialogTitle={aria["aria-label"] ?? "Language"}
      className={className}
      popupClassName="min-w-[min(300px,calc(100vw-16px))]"
    />
  );
}
