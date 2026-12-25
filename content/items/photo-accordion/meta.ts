import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "photo-accordion",
  title: "Photo Accordion",
  description: "A row of tall photos cut to strips, where the chosen one opens to its full width with a title, a sentence and a link. The photos are uncovered, not stretched: each is as big as the open one from the start and slides so the part that matters sits in its strip. The block keeps its size whatever is open, and in a narrow column the strips stack.",
  section: "Components",
  category: "Media",
  usedFor: [
    "Rooms, courses or places where a picture does the choosing",
    "The top of a portfolio with four or five kinds of work",
    "A shop page that opens one collection at a time"
  ],
  examples: [
    {
      title: "Photo Accordion",
      controls: [],
      registry: [
        "photo-accordion"
      ]
    },
    {
      title: "Pick a workshop",
      controls: [],
      registry: [
        "photo-accordion"
      ]
    }
  ],
  registry: [
    "photo-accordion"
  ],
  props: [
    {
      rows: [
        {
          name: "photos",
          type: "AccordionPhoto[]",
          default: "required",
          description: "{ id, src, alt, title, text?, action?, focus? }. focus is the point the strip keeps while closed, [left, top] in percent. action is a link or a button in the caption."
        },
        {
          name: "label",
          type: "string",
          default: "required",
          description: "Names the set for screen readers."
        },
        {
          name: "value / defaultValue / onValueChange",
          type: "string / string / (id) => void",
          default: "first photo",
          description: "The open photo. Pass value when a list beside it leads as well."
        },
        {
          name: "openOnHover",
          type: "boolean",
          default: "true",
          description: "A mouse resting on a strip for a moment opens it. Turn it off when opening changes something else on the page."
        },
        {
          name: "spread",
          type: "number",
          default: "6",
          description: "How many strips wide the open photo is, side by side."
        },
        {
          name: "headingLevel",
          type: "2 | 3 | 4",
          default: "3",
          description: "Level of the titles in the captions."
        },
        {
          name: "className",
          type: "string",
          description: "Classes for the root. [--su-pa-h:28rem] sets the height side by side, [--su-pa-open:20rem] the open photo when stacked."
        }
      ]
    }
  ],
  handles: [
    "Keeps the picture the same size while its strip opens, so nothing zooms, squashes or loads twice.",
    "Waits a moment before a hover opens a strip: a mouse on its way across opens nothing.",
    "Sets the caption at its final width from the start, so the lines do not rewrap on the way.",
    "Keeps the whole block the same height and width, so the page under it never moves.",
    "Stacks by the width of its container, not of the screen."
  ],
  states: [
    {
      state: "A strip opens",
      moves: "It widens over its photo while the other closes; the caption comes in once there is room",
      timing: "glide (about 410ms)"
    },
    {
      state: "Hover on a strip",
      moves: "The shade over it lightens",
      timing: "glide (about 410ms)"
    },
    {
      state: "Narrow container",
      moves: "Strips of 56px stack, the open photo between them",
      timing: "same"
    },
    {
      state: "Reduced motion",
      moves: "The other photo is open at once",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "photo-reflow",
      title: "Photo Reflow",
      note: "A few photos of one subject in one frame, without words on them."
    },
    {
      slug: "lightbox",
      title: "Lightbox",
      note: "The whole uncropped picture."
    }
  ],
  notes: [
    {
      title: "Accessibility",
      paragraphs: [
        "Each strip is a button named by its title that says whether it is open. Arrow keys, Home and End move along the strips and open them, and so does Tab, so the link in an open caption is always the next stop. Closed captions are out of the Tab order. The alt text of every photo stays readable."
      ]
    }
  ],
  whenToUse: [
    "Three to seven things that a photo tells apart faster than a name."
  ],
  whenNotToUse: [
    "Questions and answers: use [Accordion](/docs/accordion).",
    "A gallery to look through: use [Photo Grid](/docs/photo-grid)."
  ]
};

export default meta;
