import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "manifesto-scroll",
  title: "Manifesto Scroll",
  description:
    "A short manifesto set large on a pinned stage and read by scrolling. A reading head a few words wide moves through it: words ahead wait in the muted text colour, a little below the line, words under the head ease into place and darken. Each finished sentence locks, its marked phrase gets a highlighter stroke and a bar in the progress row fills; after the last one a signature draws itself and the signatory fades in.",
  section: "Blocks",
  category: "Marketing",
  usedFor: ["The mission or values block of an about page", "A deliberate pause partway down a long marketing page", "A founder's note or a pledge that should be read to the end"],
  examples: [
    { title: "Manifesto Scroll", controls: [], registry: ["manifesto-scroll"] },
    { title: "Your own words", controls: ["Text", "Three lines Five, longer", "Signature", "Signed None", "Callback"], registry: ["manifesto-scroll", "segmented-control"] },
    { title: "Pinned to the page", controls: [], registry: ["manifesto-scroll"] },
  ],
  registry: ["manifesto-scroll"],
  props: [
    {
      rows: [
        { name: "sentences", type: "readonly string[]", default: "manifestoSample", description: "The sentences, first to last. Wrap one phrase per sentence in asterisks, \"we say *no* early\", to give it the highlighter stroke when its sentence locks. Three to five sentences, about 50 words, fit the stage." },
        { name: "signatory", type: "{ name, role? } | null", default: "a sample signatory", description: "Who signs it, under the drawn signature. null leaves the signature out and the text ends the piece." },
        { name: "scroll", type: "\"container\" | \"page\"", default: "\"container\"", description: "container gives the piece a rounded frame with its own scrollbar (for previews and embeds); page grows the section to length × the viewport, sticks the stage with position: sticky and follows the window's scroll. In page mode no ancestor may clip overflow, or sticky cannot hold." },
        { name: "length", type: "number", default: "3.2", description: "How many stage heights of scrolling the piece takes. Raise it for longer text so each word gets the same scroll." },
        { name: "onLockedChange", type: "(count: number) => void", description: "Gets the count of locked sentences each time it goes up or down." },
        { name: "manifestoSample", type: "readonly string[]", description: "The sample sentences, exported." },
        { name: "Sample data", type: "-", description: "The sample shows only while none of sentences or signatory is given. Pass one, and what is missing is left out." },
      ],
    },
  ],
  handles: [
    "Scroll progress goes through a spring, so wheels, trackpads and scrollbar drags all move the type evenly; the spring stops once it settles and nothing runs between scrolls",
    "Every word's offset and ink come from one number and are written straight to the DOM: React renders only when the count of locked sentences changes",
    "Scrolling back unlocks sentences, clears their highlighter strokes and empties their bars, so the piece reads the same in both directions",
    "The type scales with the stage, from 28px on a phone to 64px, and the stage is 82% of the viewport tall, clamped between 520px and 820px",
    "Words are real text in reading order in one paragraph; motion only changes transform and opacity",
  ],
  states: [
    { state: "Ahead of the head", moves: "Muted text colour (still readable at large size), a quarter of an em low", timing: "follows scroll" },
    { state: "Under the head", moves: "Eases into place and darkens as the head passes, about three words at a time", timing: "spring" },
    { state: "Sentence locked", moves: "The marked phrase gets a highlighter stroke from left to right; its bar fills solid", timing: "640ms, ease-out" },
    { state: "Signature", moves: "The line draws with the scroll; the name and role rise in once it is complete", timing: "scroll, then 280ms" },
    { state: "Reduced motion", moves: "No offsets and no spring: words still darken with the scroll, strokes appear without sweeping, the signature still draws", timing: "0ms" },
  ],
  worksWith: [
    { slug: "scroll-text-reveal", title: "Scroll Text Reveal", note: "A single paragraph that lights up inside other content." },
    { slug: "hero", title: "Hero", note: "The opening statement at the top of the same page." },
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "The text is one paragraph of real words in reading order, so it selects, copies and reads in full whatever the scroll position. The progress bars are decorative and hidden.",
        "The container frame takes focus as a region carrying the signatory's name; once focused, the arrow keys, Space and Page Down scroll it. The traced line is exposed as one image labelled with the signatory's name, followed by their name and role as text.",
      ],
    },
    {
      title: "Writing for it",
      paragraphs: [
        "Keep sentences short and mark at most one phrase in each. Everything has to fit the pinned stage at once, so test the longest sentence at 390px. On a live site switch to scroll=\"page\" and keep every ancestor free of overflow clipping.",
      ],
    },
  ],
  whenToUse: ["A mission, values or pledge section that deserves slow reading.", "One editorial pause in a long marketing page."],
  whenNotToUse: [
    "A paragraph inside other content: use [Scroll Text Reveal](/docs/scroll-text-reveal).",
    "Text readers will scan for facts, or more than one stage can hold.",
  ],
};

export default meta;
