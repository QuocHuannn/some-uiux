import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "ai-translate",
  title: "AI Translate",
  description: "A message card that translates itself when the reader asks. Pick a language and the translation streams in over the dimmed original, each new sentence replacing an old one, while a chip names the language it was written in and a status line credits the model. Show original flips back in one crossfade, a failure keeps the old text and offers Retry, and right-to-left languages read the right way round.",
  section: "Components",
  category: "Chat",
  usedFor: ["Comments, tickets and chat messages written in another language", "Announcements read by teams in several regions", "Reviews or feedback shown in the reader's language with the original one click away", "Support inboxes where agents reply across languages"],
  examples: [
    { title: "AI Translate", controls: ["Source", "Streaming call Ready translations", "Failure", "Fail the next translation"], registry: ["ai-translate", "switch", "segmented-control"] },
    { title: "A thread in one language", controls: ["Read in", "As written English Deutsch العربية"], registry: ["ai-translate", "segmented-control"] },
    { title: "Edge cases", controls: ["Case", "Long text, one translation No byline, detected"], registry: ["ai-translate", "segmented-control"] },
  ],
  registry: ["ai-translate"],
  props: [
    {
      rows: [
        { name: "text", type: "string", description: "The message in its original language. A new text clears cached translations and shows the new original." },
        { name: "sourceLanguage", type: '"en" | "es" | "fr" | "de" | "pt" | "ja" | "ar" | "he"', description: "Language of text. When omitted it is guessed from the script and common words, and the chip says Detected instead of Written in." },
        { name: "languages", type: "AiTranslateLanguageCode[]", default: "en, es, fr, de, pt, ja, ar", description: "Languages in the picker, in order. The source language is always offered and marked Original." },
        { name: "value / defaultValue / onValueChange", type: "code / code / (code) => void", default: "the source language", description: "Which language is displayed; passing the source code shows the untranslated text. Control it to apply one reader preference across a thread. A default other than the source translates on mount." },
        { name: "translate", type: "({ text, from, to, signal }) => Promise<string> | AsyncIterable<string>", description: "Your model call. Return a promise of the finished text, or yield deltas from an async generator to stream real tokens. A new pick, the original toggle or unmounting cancels it through the signal. If it throws, the error text is spoken and shown as the Retry tooltip." },
        { name: "translations", type: "Partial<Record<code, string>>", description: "Translations you already have, streamed in the same way when there is no translate. A missing language fails with Retry." },
        { name: "onTranslate", type: "({ from, to, text }) => void", description: "Called once a translation has fully arrived; persist it and pass it back through translations next time." },
        { name: "onError", type: "(error, { from, to }) => void", description: "Called when a translation fails. Cancelled requests never call it." },
        { name: "author / timestamp", type: "{ name, role?, avatar? } | null / string", description: "The byline above the text. null hides it; the language chip stays." },
        { name: "model", type: "{ name: string; mark?: ReactNode }", default: '{ name: "Lumen Swift 2" }', description: "Gets credit in the footer. Its mark sits before each message and pulses during work; its name fills the footer while idle." },
        { name: "simulated", type: "boolean", default: "true without translate", description: "Adds Simulated, nothing was sent to the announcements." },
        { name: "className", type: "string", description: "On the root section." },
      ],
    },
  ],
  handles: [
    "The translation arrives in chunks of three to six words (ten characters for Japanese) every 34ms, each fading in over 140ms; nothing slides or blurs",
    "When translating starts the text on screen dims to 45%, and every sentence that starts in the new language retires one dimmed sentence, so the paragraph turns over sentence by sentence",
    "Decimals such as 3.8 stay inside their sentence, and 。！？ and ؟ end sentences too",
    "Picking another language mid-stream, showing the original or unmounting aborts the request through its AbortSignal and stops the timers",
    "Finished translations are cached for the current text, so switching back or toggling Show original is one 160ms crossfade with a 2px rise",
    "The paragraph carries the lang and dir of the language on screen, and the dimmed old sentences keep their own, so Arabic or Hebrew read right to left and screen readers pronounce both",
    "The text box follows its height on the kit glide spring through one ResizeObserver; a window resize cuts straight to the new height",
    "The picker and the toggle reserve the width of their longest label, so nothing moves under the pointer when the labels change",
  ],
  states: [
    { state: "Original", moves: "Text at rest; the status shows the model name, or Showing original after a translation", timing: "-" },
    { state: "Translating", moves: "Old text dims; chunks fade in; one old sentence leaves per new sentence; the mark pulses", timing: "200ms dim; 34ms chunks; 140ms fade" },
    { state: "Translated", moves: "Settles as plain text; status reads Translated from Spanish", timing: "spring height" },
    { state: "Cached switch", moves: "One crossfade with a 2px rise", timing: "160ms" },
    { state: "Failed", moves: "The previous text comes back at full strength; warning icon, Couldn't translate and Retry", timing: "instant" },
    { state: "Reduced motion", moves: "Chunks, crossfades and the height spring land at once; announcements stay", timing: "0ms" },
  ],
  worksWith: [
    { slug: "markdown-stream", title: "Markdown Stream", note: "For long answers with headings and lists; AI Translate renders one plain paragraph." },
    { slug: "shimmer-text", title: "Shimmer text", note: "A calm label for other in-progress AI work beside the card." },
    { slug: "menu", title: "Menu", note: "The language picker is the kit Menu with radio rows." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The card is a labelled section (Message from Marisol Ortega). A polite status region speaks only at the start, on completion, when the original comes back and on failure, never per chunk, and the text is marked aria-busy during a stream.",
        "The picker is a menu of radio rows with the current language checked, opened with Enter, Space or Arrow down; arrows, Home, End and type-ahead move through it and Escape returns focus. Picking the language that just failed retries it. Show original is a pressed button whose label turns into Show translation. Status is never colour alone: a mark or a warning icon always comes with words.",
      ],
    },
    {
      title: "Wiring a real model",
      paragraphs: [
        "Return an async generator from translate that yields the text deltas your API streams, and pass the signal to fetch so a switch cancels the network call. A Promise<string> works too; the card then streams the result in chunks itself.",
        "Cache lives per instance and per text. To keep translations across sessions, store them from onTranslate and hand them back through translations.",
      ],
    },
  ],
  whenToUse: ["One message, comment or paragraph that some readers need in another language, translated on demand and reversible."],
  whenNotToUse: [
    "Translating the whole interface: use your i18n framework.",
    "Long documents with structure: render them with [Markdown Stream](/docs/markdown-stream).",
    "Live captions of speech: use a realtime transcript.",
  ],
};

export default meta;
