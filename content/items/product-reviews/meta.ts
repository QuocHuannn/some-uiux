import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "product-reviews",
  title: "Product Reviews",
  description: "The reviews part of a product page. The bars filter by score, customers' photos open in a viewer, and people can sort, vote a review helpful and write their own with stars and photos. A sent review waits at the top as being checked. One that did not get through keeps every word.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Product pages in a shop",
    "Stays, courses and services with written feedback",
    "A first review on something new"
  ],
  examples: [
    {
      title: "Product Reviews",
      controls: [],
      registry: [
        "product-reviews"
      ]
    },
    {
      title: "First review, on a bad line",
      controls: [
        "Connection in this demo",
        "Drops once Good line"
      ],
      registry: [
        "product-reviews"
      ]
    },
    {
      title: "Guests of a small hotel",
      controls: [],
      registry: [
        "product-reviews"
      ]
    }
  ],
  registry: [
    "product-reviews"
  ],
  props: [
    {
      title: "ProductReviews",
      rows: [
        {
          name: "reviews",
          type: "Review[]",
          default: "required",
          description: "{ id, author, avatar?, score, title?, body, date, verified?, variant?, photos?, helpful?, voted?, reply? }. voted: the person looking already found it helpful. Scores are whole stars. It filters, sorts and pages them itself."
        },
        {
          name: "counts",
          type: "number[]",
          default: "counted from the reviews",
          description: "Ratings per score, ones first, when you also collect scores without words."
        },
        {
          name: "onSubmit",
          type: "(draft) => Promise",
          description: "Sends a review: { score, title, body, author, photos: File[] }. Reject to keep the form open. Without it there is no form."
        },
        {
          name: "onHelpful",
          type: "(review, helpful) => Promise",
          description: "Saves a vote. Reject to take it back. Without it there is no button. Send voted with the review next time, so the button starts pressed."
        },
        {
          name: "defaultSort",
          type: "\"helpful\" | \"newest\" | \"highest\" | \"lowest\"",
          default: "\"helpful\"",
          description: "Ties go to the newer review."
        },
        {
          name: "pageSize / minLength / maxPhotos",
          type: "number",
          default: "5 / 20 / 4",
          description: "Reviews per page, fewest characters, most photos. 0 photos leaves them out."
        },
        {
          name: "author",
          type: "string",
          description: "Fills in the name for someone who is signed in."
        },
        {
          name: "label / locale / messages / className",
          type: "…",
          default: "the title / \"en-US\"",
          description: "Name for screen readers, dates, and every string."
        }
      ]
    },
    {
      title: "Helpers in product-reviews-utils.ts",
      rows: [
        {
          name: "averageOf / countScores / filterReviews / sortReviews",
          type: "functions",
          description: "The same maths for a server or a product card, so the numbers agree."
        }
      ]
    }
  ],
  handles: [
    "The score bars, the photo filter and the order work together, and the line above says how many are showing.",
    "Long reviews fold after five lines, only where the text is really cut off.",
    "A vote counts at once and is taken back, with a word about it, when saving fails. It holds while people page and filter.",
    "The form moves to the first thing that is missing and says what it needs.",
    "Photos over 10 MB or in a format the page cannot show are left out by name; the rest stay.",
    "Closing the form half way keeps the draft for as long as the page is open.",
    "A sent review is seen by its author only and is not in the average until it is published."
  ],
  states: [
    {
      state: "Sending",
      moves: "The button is busy, the fields wait and the form cannot be closed by accident",
      timing: "until answered"
    },
    {
      state: "Sent",
      moves: "The form closes and the review stands at the top, marked Being checked",
      timing: "-"
    },
    {
      state: "Failed",
      moves: "The form stays open with everything in it and says so",
      timing: "-"
    },
    {
      state: "No reviews yet",
      moves: "An empty frame with the button to write one",
      timing: "-"
    }
  ],
  worksWith: [
    {
      slug: "rating",
      title: "Rating",
      note: "The stars and the bars."
    },
    {
      slug: "lightbox",
      title: "Lightbox",
      note: "Opens the photos."
    },
    {
      slug: "testimonials",
      title: "Testimonials",
      note: "Quotes you chose, for a landing page."
    }
  ],
  notes: [
    {
      title: "Checking reviews",
      paragraphs: [
        "What happens between sent and published is yours. If you turn a review down, tell the person why; this block does not."
      ]
    },
    {
      title: "Many reviews",
      paragraphs: [
        "Everything is sorted in the browser. For more than a few hundred, send the most useful ones and pass the full counts."
      ]
    }
  ],
  whenToUse: [
    "People decide by what others wrote."
  ],
  whenNotToUse: [
    "Quotes for marketing: use [Testimonials](/docs/testimonials).",
    "A score alone: use [Rating](/docs/rating)."
  ]
};

export default meta;
