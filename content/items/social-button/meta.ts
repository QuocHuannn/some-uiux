import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "social-button",
  title: "Social Button",
  description: "A sign-in button for the common providers and your own. A neutral outline, a brand fill that keeps to Google, Apple and Microsoft's own styles, or just the icon.",
  section: "Components",
  category: "Actions",
  usedFor: [
    "Sign-in and sign-up screens",
    "Linking an account in settings",
    "An SSO row with your own identity provider",
    "A compact icon row under an email form"
  ],
  examples: [
    {
      title: "Social Button",
      controls: [
        "![Social Button preview]",
        "![Social Button preview]",
        "![Social Button preview]"
      ],
      registry: [
        "social-button"
      ],
    },
    {
      title: "Social Button 2",
      controls: [],
      registry: [
        "social-button"
      ],
    },
    {
      title: "Social Button 3",
      controls: [],
      registry: [
        "social-button"
      ],
    },
    {
      title: "Social Button 4",
      controls: [],
      registry: [
        "social-button"
      ],
    }
  ],
  registry: [
    "social-button"
  ],
  props: [
    {
      rows: [
        {
          name: "provider",
          type: "SocialProvider | { id, label, icon? }",
          description: "One of the 24 built-in names, or your own."
        },
        {
          name: "variant",
          type: "outline | brand | icon",
          default: "outline",
          description: "Neutral with a full-colour mark, the brand fill, or a square icon-only button."
        },
        {
          name: "size",
          type: "xs | sm | md | lg",
          default: "md",
          description: "The Button sizes."
        },
        {
          name: "verb",
          type: "string",
          default: "Continue with",
          description: "The aria-label is the verb plus the name, such as Sign in with Google."
        },
        {
          name: "showVerb",
          type: "boolean",
          default: "true for brand",
          description: "Show the verb in the label, not only the name. The official styles ask for it."
        },
        {
          name: "loading / disabled",
          type: "boolean",
          default: "false",
          description: "As the Button. A spinner replaces the mark; clicks are ignored while loading."
        },
        {
          name: "Brand colours",
          type: "-",
          description: "Google: white or #131314 with a grey ring. Apple: black or white. Microsoft: white or #2F2F2F. The others use their own colour with black or white text."
        },
        {
          name: "Logos",
          type: "-",
          description: "The marks are Simple Icons paths (CC0). Trademarks belong to their owners; use them under each provider's sign-in guidelines. See LICENSES.md."
        }
      ]
    }
  ],
  handles: [
    "Ships marks for 24 providers and takes your own as { id, label, icon }.",
    "Three looks: a neutral outline with the full-colour mark, a brand fill, and a square icon-only button with a tooltip.",
    "Follows the official sign-in styles for Google, Apple and Microsoft in the brand look, light and dark, and never recolours their marks.",
    "Turns the near-black marks (Apple, GitHub, X, Notion, TikTok, Slack) white on a dark surface.",
    "Names each button for assistive tech as the verb plus the provider, such as Continue with GitHub, and hides the mark from it.",
    "Uses the Button sizes, loading state and disabled state as they are."
  ],
  states: [
    {
      state: "Hover",
      moves: "The surface shifts a little toward the text colour",
      timing: "120ms, ease-out"
    },
    {
      state: "Press",
      moves: "The button scales to 0.97",
      timing: "120ms, ease-out"
    },
    {
      state: "Loading",
      moves: "A spinner replaces the mark and the button ignores clicks",
      timing: "none"
    },
    {
      state: "Focus",
      moves: "A ring around the button",
      timing: "colour only"
    },
    {
      state: "Reduced motion",
      moves: "No press scale, no spinner sweep",
      timing: "0ms"
    }
  ],
  worksWith: [
    {
      slug: "auth-card",
      title: "Auth",
      note: "Uses it for its provider row."
    },
    {
      slug: "button",
      title: "Button",
      note: "The base: sizes, loading and disabled come from it."
    },
    {
      slug: "tooltip",
      title: "Tooltip",
      note: "Names the icon-only variant on hover and focus."
    }
  ],
  notes: [],
  whenToUse: [
    "Sign-in buttons for one-tap providers, in a row of full buttons or a row of icons.",
    "Linking or unlinking an account in settings."
  ],
  whenNotToUse: [
    "A plain action that is not a sign-in: use [Button](/docs/button).",
    "A whole sign-in form with email, code and providers: use [Auth](/docs/auth-card)."
  ]
};

export default meta;
