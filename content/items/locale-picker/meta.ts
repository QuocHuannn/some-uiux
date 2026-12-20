import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "locale-picker",
  title: "Locale Picker",
  description:
    "A language and region picker that lists each locale under its own name (Deutsch, Tiếng Việt, العربية) with its tag and its name in your language beside it. Search finds a locale by any of the three, with or without accents, and by its tag written either way (pt-BR or pt_BR). The browser's languages sit on top, and a pick hands back the text direction so the app can set lang and dir. All names come from the browser, so nothing is shipped and no flags are guessed.",
  section: "Components",
  category: "Forms",
  usedFor: ["The interface language in account or workspace settings", "The language of a document, a help article or a generated reply", "Locale-aware formatting: dates, numbers and money for a region"],
  examples: [
    { title: "Locale Picker", controls: ["Names in", "English · Español · 日本語", "Order", "By own name · As given"], registry: ["locale-picker", "form-field", "segmented-control"] },
    { title: "Only the shipped translations", controls: [], registry: ["locale-picker", "form-field"] },
  ],
  registry: ["locale-picker"],
  props: [
    {
      rows: [
        { name: "value / defaultValue / onValueChange", type: "string / (tag, info) => void", description: "A BCP 47 tag. Input is tidied to the canonical form (en_us → en-US, iw → he); a malformed tag shows the placeholder. info has nativeName, name, language, region and dir." },
        { name: "locales", type: "readonly string[]", default: "DEFAULT_LOCALES", description: "The locales offered: 54 widely used ones by default. Duplicates and malformed tags are dropped; the current value is always offered." },
        { name: "displayLocale", type: "string", default: "\"en\"", description: "The language of each row's second name and of the sort order." },
        { name: "sort", type: "\"native\" | \"given\"", default: "\"native\"", description: "Sort by each locale's own name, or keep the order of locales." },
        { name: "showPreferred / preferredLabel", type: "boolean / string", default: "true / \"From your browser\"", description: "Pins up to three offered locales that match the browser's languages. zh-TW finds zh-Hant-TW; a bare language (fr) or a region you do not offer (en-NZ) takes the language's likely region (fr-FR, en-US), else its first offered locale." },
        { name: "presentation", type: "\"popover\" | \"dialog\" | \"auto\"", default: "\"auto\"", description: "A popover on desktop, a bottom sheet with search on phones and touch (from Combobox)." },
        { name: "size / placeholder / disabled / invalid", type: "Combobox props", description: "As on Combobox." },
        { name: "id / name / aria-*", type: "string", description: "id goes on the trigger for FormField or <label for>; name submits the canonical tag with a form." },
        { name: "canonicalLocale / localeInfo / listLocales / localeDirection / matchPreferred", type: "pure functions", description: "Tidy a tag, read its names and direction, build the list, and match the browser's languages against what you offer." },
      ],
    },
  ],
  handles: [
    "Names read from the browser in the locale's own language; when the browser has no data for that language the row says so by showing its name in your language instead of a wrong native name.",
    "Search by own name, translated name, tag (with - or _), language code, or the region's name in either language: “brasil”, “brazil”, “pt_br” and “BR” all find pt-BR.",
    "Right-to-left names (Arabic, Hebrew, Persian, Urdu) keep their direction and brackets inside a left-to-right row, and the pick reports dir=\"rtl\".",
    "Regional variants sort together (Español (España), Español (México)) because names use the standard “Language (Region)” form.",
    "No flags: a flag names a country, not a language, and many languages span several.",
    "The browser's languages are pinned after mount, so the server render and the first paint match; a languagechange event refreshes them.",
  ],
  states: [
    { state: "Closed", moves: "The native name, its tag and a language glyph in the trigger", timing: "none" },
    { state: "Open", moves: "Popover (or bottom sheet) with search focused and the chosen locale highlighted", timing: "120ms, ease out" },
    { state: "No match", moves: "A line suggesting an own name, an English name or a tag", timing: "none" },
    { state: "Reduced motion", moves: "The panel appears without the fade", timing: "0ms" },
  ],
  worksWith: [
    { slug: "combobox", title: "Combobox", note: "Used by it: the trigger, list, search and phone sheet." },
    { slug: "timezone-picker", title: "Timezone Picker", note: "Sits beside it in regional settings." },
    { slug: "form-field", title: "Form Field", note: "Label, hint and error around the trigger." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "A Combobox: the trigger is a button with role combobox named by its label; the list is a listbox driven from the search field with aria-activedescendant, and Escape returns focus to the trigger. Each option is read as its own name, tag and translated name.",
        "Options do not carry a lang attribute (Combobox rows are plain text), so a screen reader reads every name with the page's voice. Set lang and dir on your own content from the info the pick hands back.",
      ],
    },
  ],
  whenToUse: ["Any setting that stores a locale tag, where people should find their language by the name they know it by."],
  whenNotToUse: ["Two or three languages: a [Segmented Control](/docs/segmented-control) or a [Select](/docs/select) shows them all at once.", "Choosing a country for an address or a phone number: use [Address Input](/docs/address-input) or [Phone Input](/docs/phone-input)."],
};

export default meta;
