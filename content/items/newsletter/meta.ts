import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "newsletter",
  title: "Newsletter",
  description: "An email sign-up on its own: an inline band between sections or a small card for a sidebar or blog post. It checks the address, shows progress, then a confirmation in the same space.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Changelog by email",
    "Release updates sign-up",
    "Blog subscribe",
    "Sidebar offer"
  ],
  examples: [
    {
      title: "Newsletter",
      controls: [
        "Variant",
        "Inline Centered Card"
      ],
      registry: [
        "newsletter"
      ],
    }
  ],
  registry: [
    "newsletter"
  ],
  props: [
    {
      rows: [
        {
          name: "onSubscribe",
          type: "(email) => Promise<void | string>",
          description: "Gets the trimmed address. Return a string or throw an Error to show a message."
        },
        {
          name: "variant",
          type: "\"inline\" | \"centered\" | \"card\"",
          default: "\"inline\"",
          description: "A band with the copy beside the form, a centred band, or a compact card."
        },
        {
          name: "title / text / meta",
          type: "ReactNode",
          description: "Heading, one line on what they'll get, and a small detail such as how often."
        },
        {
          name: "note",
          type: "ReactNode | boolean",
          default: "true",
          description: "Small print under the field. true uses a default no-spam line."
        },
        {
          name: "submitLabel / placeholder",
          type: "string",
          default: "\"Subscribe\"",
          description: "Button and field text."
        },
        {
          name: "successText",
          type: "(email) => ReactNode",
          description: "What to say once it worked."
        }
      ]
    }
  ],
  handles: [
    "Offers an email sign-up as an inline band with copy on the left and the form on the right, a centred band, or a compact card.",
    "Checks the address with newsletterError once the field has been touched, and focuses the input when a submit is blocked.",
    "Calls onSubscribe and treats a returned string or a thrown error as the failure message shown under the field.",
    "Swaps the form for a confirmation row that names the address, or your successText, in the same space.",
    "Replaces the button label with a spinner while loading and keeps the button width, so the form does not jump.",
    "Takes a title, text, meta line such as the reader count, and a note that you can replace or hide with note={false}."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The form paints with its note under the field",
      timing: "none"
    },
    {
      state: "Invalid address",
      moves: "The field turns invalid and the message replaces the note",
      timing: "none, at once"
    },
    {
      state: "Subscribing",
      moves: "The label hides and a spinner shows in its place",
      timing: "none"
    },
    {
      state: "Success",
      moves: "The form becomes the confirmation row",
      timing: "none, at once"
    },
    {
      state: "Reduced motion",
      moves: "The spinner stops spinning",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "input",
      title: "Input",
      note: "Installed with it. The address field is an Input with the invalid style."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. The submit button uses the primary button class with its own spinner."
    },
    {
      slug: "blog-post",
      title: "Blog post",
      note: "Pairs with it: the card variant fits under an article or in its side column."
    }
  ],
  notes: [],
  whenToUse: [
    "A sign-up as a side offer: the end of a post, a blog sidebar, between sections.",
    "A changelog or release-notes list, in the card variant beside the entries."
  ],
  whenNotToUse: [
    "The closing ask of a landing page: use [CTA Section](/docs/cta-section).",
    "Collecting more than an email: use a full form: use [Contact Section](/docs/contact-section)."
  ]
};

export default meta;
