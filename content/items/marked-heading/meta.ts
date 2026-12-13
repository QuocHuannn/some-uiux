import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "marked-heading",
  title: "Marked Heading",
  description: "A big heading that looks like an editor has gone over it: a selection box with handles, a marker swipe, accent ink, a loose underline or a hand-drawn circle, plus an optional handwritten note with an arrow. The marks draw once as the heading comes into view, and screen readers hear only the plain words.",
  section: "Components",
  category: "Effects",
  usedFor: ["Landing heroes", "Section headlines", "Launch pages", "Feature callouts", "Pricing headers"],
  examples: [
    {
      title: "Marked Heading",
      controls: ["Second mark", "Highlight Scribble Circle Accent", "Note", "Top-left Top-right Bottom-left Bottom-right", "Language", "English Tiếng Việt", "Replay"],
      registry: ["marked-heading"],
    },
    { title: "The marks", controls: [], registry: ["marked-heading"] },
    { title: "Vietnamese", controls: [], registry: ["marked-heading"] },
    { title: "Inside your own heading", controls: [], registry: ["marked-heading"] },
    { title: "A note on its own", controls: [], registry: ["marked-heading"] }
  ],
  registry: ["marked-heading"],
  props: [
    {
      rows: [
        {
          name: "children",
          type: "string | ReactNode",
          description: "A string where marked words are written as [words]{select}, {highlight}, {accent}, {scribble} or {circle}. Unknown marks are left as typed and \\[ prints a literal bracket. Or pass your own nodes with Mark."
        },
        {
          name: "as / size",
          type: "ElementType / \"md\" | \"lg\" | \"xl\" | \"2xl\"",
          default: "\"h2\" / none",
          description: "The heading element, and a display size from 48 to 124px. Without a size the heading keeps whatever font size you give it."
        },
        {
          name: "note / noteCorner",
          type: "ReactNode / \"top-left\" | \"top-right\" | \"bottom-left\" | \"bottom-right\"",
          default: "- / \"top-right\"",
          description: "A handwritten note above (top) or below (bottom) the heading on that side, with an arrow pointing in."
        },
        {
          name: "reveal",
          type: "\"view\" | \"load\" | \"off\"",
          default: "\"view\"",
          description: "view plays once when the heading scrolls in after load (if it is on screen at load it simply rests); load plays on first paint with CSS only, for a hero; off never animates."
        },
        { name: "className / wrapperClassName", type: "string", description: "Classes for the heading, and for the wrapper around the heading and its note." },
        { name: "Mark", type: "{ kind, children, order?, seed?, className? }", default: "order 0", description: "One mark inside your own nodes. order sets its turn in the reveal (40ms apart, up to 4 steps); seed varies the hand-drawn stroke." },
        { name: "MarkedText", type: "{ children, reveal?, className? }", default: "reveal \"view\"", description: "An inline run that plays its marks the same way, for a heading you already have." },
        { name: "HandNote", type: "{ children, corner?, className? }", default: "corner \"top-right\"", description: "The note by itself, in the flow, with its arrow pointing at the content." },
        {
          name: "--su-mark / --su-marker / --su-hand-font",
          type: "CSS",
          default: "--primary / ink at 30% / system handwriting faces",
          description: "The ink of every mark (these demos use blue because the docs accent is the text colour), the marker colour, and the note's typeface. Point --su-hand-font at a hosted face for Vietnamese or a consistent look."
        }
      ]
    }
  ],
  handles: [
    "Marks words in a headline the way an editor marks up a draft: a selection box with four handles, a marker swipe, accent ink, a scribbled underline or a circle.",
    "Accepts marks inline in a plain string, [the words]{select}, or as Mark elements inside your own heading.",
    "Draws every stroke from a seed taken from the words, so server and browser agree and no two marks look stamped.",
    "Adds a short handwritten note at any corner with a curved arrow, placed in the flow so it never covers the copy.",
    "Plays once as the heading scrolls in: the box fades and its handles pop, strokes draw left to right, the arrow comes last.",
    "Keeps the words plain for assistive tech; every mark is decoration."
  ],
  states: [
    { state: "First render", moves: "Marks shown at rest", timing: "none" },
    { state: "Scrolls into view after load", moves: "The box fades in and its handles pop; strokes draw left to right; marks follow 40ms apart; the note and arrow come last", timing: "180ms and 120ms ease out; strokes 280ms ease out" },
    { state: "Reduced motion", moves: "Every mark shows in its final state", timing: "0ms" }
  ],
  worksWith: [
    { slug: "display-heading", title: "Display Heading", note: "Put a MarkedText inside it to mark a few words." },
    { slug: "hero", title: "Hero", note: "A marked title with reveal=\"load\"." }
  ],
  notes: [],
  whenToUse: [
    "A landing or launch headline where one or two words deserve an editor's mark.",
    "A section heading or feature callout with a short handwritten aside."
  ],
  whenNotToUse: [
    "Body copy or UI labels: marks only read well at display sizes.",
    "A plain large heading with no marks: use [Display Heading](/docs/display-heading)."
  ]
};

export default meta;
