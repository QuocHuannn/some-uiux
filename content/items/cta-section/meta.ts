import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "cta-section",
  title: "CTA Section",
  description: "The closing ask: a headline, a line that lowers the risk, and one or two buttons or an email field, on a plain, accent or inverted panel. A background is opt-in.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Closing call to action",
    "Join the waitlist",
    "Start free trial",
    "Book a demo"
  ],
  examples: [
    {
      title: "CTA Section",
      controls: [
        "Tone",
        "Plain Accent Inverted"
      ],
      registry: [
        "cta-section"
      ],
    },
    {
      title: "Email capture",
      controls: [],
      registry: [
        "cta-section"
      ],
    }
  ],
  registry: [
    "cta-section"
  ],
  props: [
    {
      rows: [
        {
          name: "title / lead",
          type: "ReactNode",
          description: "The ask, and one line that lowers the risk (trial length, no card, time to set up)."
        },
        {
          name: "primary / secondary",
          type: "{ label, href?, onClick?, external? }",
          description: "One or two buttons."
        },
        {
          name: "capture",
          type: "{ onSubmit, placeholder?, button?, note?, thanks? }",
          description: "An email field. onSubmit gets a trimmed address; throw an Error to show its message. Shows thanks once it resolves."
        },
        {
          name: "tone",
          type: "\"plain\" | \"accent\" | \"inverted\"",
          default: "\"plain\"",
          description: "The panel colour."
        },
        {
          name: "background",
          type: "ReactNode",
          description: "Opt-in: one of our Backgrounds behind the panel, filling it."
        },
        {
          name: "layout",
          type: "\"center\" | \"split\"",
          default: "\"center\"",
          description: "Centred, or text left and actions right from 1024px."
        }
      ]
    }
  ],
  handles: [
    "Closes a page with a title, a lead and up to two actions: primary and secondary, each a MarketingAction with a label and a link or handler.",
    "Adds an email capture beside or instead of the buttons, with onSubmit, a placeholder, a button label, a thanks line and a note.",
    "Checks the address with looksLikeEmail, shows a busy button while onSubmit runs, and shows the message of a thrown error in the line under the field.",
    "Replaces the form with the thanks text in a status region once the submit resolves.",
    "Sets the panel tone to plain, accent or inverted, and swaps the button variants so they read on the dark tones.",
    "Places a background (one of the Backgrounds) behind the panel, and switches layout from centred to split with actions on the right from 1024px."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The panel paints as it is",
      timing: "none"
    },
    {
      state: "Submitting",
      moves: "The button shows its loading state",
      timing: "none"
    },
    {
      state: "Error",
      moves: "The message replaces the note under the field",
      timing: "none, at once"
    },
    {
      state: "Success",
      moves: "The form is replaced by the thanks line",
      timing: "none, at once"
    }
  ],
  worksWith: [
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. The primary and secondary actions are Button variants chosen by tone."
    },
    {
      slug: "input",
      title: "Input",
      note: "Installed with it. The capture field is a large Input with the invalid style on error."
    },
    {
      slug: "newsletter",
      title: "Newsletter",
      note: "Pairs with it: the CTA capture is the closing ask, the Newsletter block is a separate offer."
    }
  ],
  notes: [],
  whenToUse: [
    "The last section before the footer: one ask with a short reason to act now.",
    "A newsletter or waitlist sign-up in the middle or end of a page."
  ],
  whenNotToUse: [
    "Asks tied to a date, shown on every page: use [Announcement Bar](/docs/announcement-bar)."
  ]
};

export default meta;
