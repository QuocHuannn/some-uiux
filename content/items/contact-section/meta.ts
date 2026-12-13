import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "contact-section",
  title: "Contact Section",
  description: "The ways to reach you beside a short form: name, email, topic and message. It validates as people fix fields, then shows a thank-you of the same height so the page doesn't jump. The company, address and contact details are fictional.",
  section: "Blocks",
  category: "Marketing",
  usedFor: [
    "Talk to sales",
    "Support request form",
    "Partnership enquiry",
    "Office and chat details"
  ],
  examples: [
    {
      title: "Contact Section",
      controls: [
        "Layout",
        "Split Cards Simple"
      ],
      registry: [
        "contact-section"
      ],
    }
  ],
  registry: [
    "contact-section"
  ],
  props: [
    {
      rows: [
        {
          name: "onSubmit",
          type: "({ name, email, topic, message }) => Promise<void | string>",
          description: "Gets trimmed values. Return a string or throw an Error to show a message."
        },
        {
          name: "topics",
          type: "string[]",
          default: "4 defaults",
          description: "Choices for the topic select. [] drops the field."
        },
        {
          name: "methods",
          type: "{ label, value, href?, icon?, note? }[]",
          default: "[]",
          description: "Email, chat, office, phone. MethodIcons has icons for these."
        },
        {
          name: "minMessage / maxMessage",
          type: "number",
          default: "10 / 2000",
          description: "Message length limits. The field shows a counter."
        },
        {
          name: "layout",
          type: "\"split\" | \"cards\" | \"simple\"",
          default: "\"split\"",
          description: "Methods beside the form, methods as cards above it, or a centred form with the methods as links."
        },
        {
          name: "formSide",
          type: "\"right\" | \"left\"",
          default: "\"right\"",
          description: "Split layout: which side the form sits on from 820px."
        },
        {
          name: "successText",
          type: "(values) => ReactNode",
          description: "The thank-you text."
        },
        {
          name: "eyebrow / title / lead",
          type: "ReactNode",
          description: "The heading beside the form."
        }
      ]
    }
  ],
  handles: [
    "Pairs a form of name, email, topic and message with a list of contact methods, each with a label, value, link, icon and note.",
    "Validates on submit and re-validates on every change afterwards, so each error clears as the field is fixed.",
    "Moves focus to the first invalid field in the order name, email, topic and message when a submit fails.",
    "Limits the message length from minMessage and maxMessage, and drops the topic Select when you pass an empty topics list.",
    "Replaces the form with a thank-you panel that keeps the form's measured height, and offers Send another message to reset.",
    "Shows a failure from onSubmit, returned as a string or thrown, under the button, and lays out as split, cards or simple, with formSide to flip the split."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The form paints with its hint line",
      timing: "none"
    },
    {
      state: "Field error",
      moves: "The message appears under the field and clears when the value is fixed",
      timing: "none, at once"
    },
    {
      state: "Sending",
      moves: "The label hides and a spinner shows, and the fields are disabled",
      timing: "none"
    },
    {
      state: "Sent",
      moves: "The form becomes a thank-you panel of the same height",
      timing: "none, at once"
    },
    {
      state: "Method link hover",
      moves: "The link colour and underline change",
      timing: "120ms, ease out"
    },
    {
      state: "Reduced motion",
      moves: "The spinner stops spinning",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "select",
      title: "Select",
      note: "Installed with it. The Topic field is a Select built from the topics list."
    },
    {
      slug: "input",
      title: "Input",
      note: "Installed with it. Name and email use Field and Input, and the message uses Textarea."
    },
    {
      slug: "faq-section",
      title: "FAQ section",
      note: "Pairs with it: its Still have questions card links down to this form."
    }
  ],
  notes: [],
  whenToUse: [
    "A contact page: the ways to reach you and a short form for the rest.",
    "Sales or partnership enquiries routed by topic."
  ],
  whenNotToUse: [
    "Questions with known answers: answer them first: use [FAQ Section](/docs/faq-section)."
  ]
};

export default meta;
