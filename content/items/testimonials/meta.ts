import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "testimonials",
  title: "Testimonials",
  description: "Quotes from customers as a masonry grid, a carousel that pauses when you read it, or one large quote. Each card has a name, role, company and an optional star rating. Carousel and Quote are variants that build on the grid. The people, quotes and companies shown are fictional.",
  section: "Blocks",
  category: "Marketing",
  variants: [
    {
      title: "Testimonials",
      description: "Customer quotes as a masonry grid with highlighted quotes: name, role, company, avatar or initials and an optional star rating. The carousel and large-quote layouts are variants that build on it."
    },
    {
      title: "Testimonials Carousel",
      description: "Customer quotes one slide at a time: auto-advance that pauses on hover, focus, off screen or the pause button, arrow keys and dots, reduced motion respected. Builds on testimonials."
    },
    {
      title: "Testimonials Faces",
      description: "One quote above a row of faces: picking a face brings its quote in with a soft cross-fade, and a thin ring around the active face times autoplay. Tabs with arrow keys, pause on hover, focus and off screen, a polite live region. Builds on testimonials."
    },
    {
      title: "Testimonials Quote",
      description: "One customer quote set large, with the person, their role and an optional rating. Builds on testimonials."
    },
    {
      title: "Testimonials Stage",
      description: "A portrait-led story: a large portrait beside one big quote, switched with tabs, arrows and a progress row. Crossfade, a live region, optional autoplay that pauses on hover, focus and off screen. Builds on testimonials."
    }
  ],
  usedFor: [
    "Customer quotes wall",
    "Agent team reviews",
    "Launch social proof",
    "Rated reviews grid",
    "Landing page quotes"
  ],
  examples: [
    {
      title: "Testimonials",
      controls: ["Columns","2 3"],
      registry: ["testimonials"],
    },
    {
      title: "Carousel",
      controls: [],
      registry: ["testimonials-carousel"],
    },
    {
      title: "Quote",
      controls: [],
      registry: ["testimonials-quote"],
    },
    {
      title: "Stage",
      controls: ["Autoplay"],
      registry: ["testimonials-stage"],
    },
    {
      title: "Faces",
      controls: ["Autoplay"],
      registry: ["testimonials-faces"],
    }
  ],
  registry: [
    "testimonials",
    "testimonials-carousel",
    "testimonials-quote",
    "testimonials-stage",
    "testimonials-faces"
  ],
  props: [
    {
      rows: [
        {
          "name": "items",
          "type": "{ quote, name, role?, company?, avatar?, rating?, highlight?, href? }[]",
          "description": "The quotes. highlight makes a card larger in the grid."
        },
        {
          "name": "columns",
          "type": "2 | 3",
          "default": "3",
          "description": "Grid columns at full width (Testimonials)."
        },
        {
          "name": "interval",
          "type": "number",
          "default": "6000",
          "description": "Auto-advance in ms; 0 turns it off (TestimonialsCarousel)."
        },
        {
          "name": "index",
          "type": "number",
          "default": "first highlighted",
          "description": "Which quote to show (TestimonialsQuote)."
        },
        {
          "name": "metrics (Testimonial)",
          "type": "{ value, label }[]",
          "description": "Up to three figures that back the quote, shown beside it: { value: \"10 min\", label: \"to review a run, was 3 h\" }."
        },
        {
          "name": "context (Testimonial)",
          "type": "string",
          "description": "One line under the name, e.g. when or how they rolled it out."
        },
        {
          "name": "interval (Stage)",
          "type": "number",
          "default": "0",
          "description": "ms per story; 0 keeps TestimonialsStage manual. Pauses on hover, focus, off screen and with the pause button."
        },
        {
          "name": "eyebrow / title / lead / align",
          "type": "ReactNode / start | center",
          "description": "The section heading, on every layout."
        },
        {
          "name": "footnote",
          "type": "ReactNode",
          "description": "Small print under the quotes, e.g. where they come from."
        },
        {
          "name": "spacing",
          "type": "\"default\" | \"tight\"",
          "default": "\"default\"",
          "description": "Section padding: 64 / 96px (phone / desktop), or 40 / 56px inside a page or a frame."
        }
      ]
    }
  ],
  handles: [],
  states: [],
  worksWith: [],
  notes: [],
  whenToUse: [],
  whenNotToUse: []
};

export default meta;
