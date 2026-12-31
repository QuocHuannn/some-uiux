import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "error-pages",
  title: "Error Pages",
  description: "404 with search and popular links, 500 with retry, a status link and a copyable error ID, and Maintenance with a live ETA and a notify-me form. Each takes an illustration; the Empty States drawings fit. The 404 also takes a wide scene: a tunnel in the zero, which you pull open to walk home.",
  section: "Blocks",
  category: "Layout",
  usedFor: [
    "404 not found page",
    "500 server error",
    "Planned maintenance page",
    "Failed run fallback",
    "Error ID for support"
  ],
  examples: [
    {
      "title": "Error Pages",
      "controls": [],
      "registry": [
        "error-pages"
      ],
    },
    {
      "title": "500",
      "controls": [],
      "registry": [
        "error-pages"
      ],
    },
    {
      "title": "Maintenance",
      "controls": [],
      "registry": [
        "error-pages"
      ],
    },
    {
      "title": "A tunnel home",
      "controls": [],
      "registry": [
        "error-pages"
      ],
    }
  ],
  registry: [
    "error-pages"
  ],
  props: [
    {
      rows: [
        {
          name: "art",
          type: "ReactNode",
          description: "An illustration about 160px tall, above the title. The Empty States drawings with title and description set to null fit."
        },
        {
          name: "title / description",
          type: "ReactNode",
          default: "per page",
          description: "Plain words: what happened and what to do next."
        },
        {
          name: "fullHeight",
          type: "boolean",
          default: "true",
          description: "Centre in the viewport height (minus a 64px header), or only in the parent."
        },
        {
          name: "as",
          type: "\"h1\" | \"h2\"",
          default: "\"h1\"",
          description: "Heading level of the title. Use h2 when the page sits inside another page, such as a docs demo."
        }
      ]
    },
    {
      rows: [
        {
          name: "scene",
          type: "ReactNode",
          description: "404: a wide illustration that shows the code itself, up to 672px wide, in place of art and the small 404. The code is then only read out."
        },
        {
          name: "search",
          type: "{ action?, onSearch?, placeholder?, label? }",
          description: "404: a labelled search form. action submits to ?q=; onSearch hands you the query."
        },
        {
          name: "links / home",
          type: "{ label, href, description? }[] / { label?, href }",
          default: "[] / /",
          description: "404: popular destinations, then a link home."
        },
        {
          name: "onRetry",
          type: "() => unknown",
          description: "500: Try again; a returned promise shows a spinner until it settles."
        },
        {
          name: "errorId / statusHref / supportHref",
          type: "string",
          description: "500: the id with a Copy button (copies the id, page and time), the status page and support."
        },
        {
          name: "eta / locale",
          type: "Date | string | number / string",
          description: "Maintenance: shown as \"back in about 40 minutes, around 2:30 PM\" and updated every 30 seconds, after the page loads in the reader's timezone."
        },
        {
          name: "subscribe",
          type: "{ onSubscribe, placeholder?, button?, thanks? }",
          description: "Maintenance: an email field; a thrown message shows under it."
        }
      ]
    },
    {
      title: "NotFoundTunnel",
      rows: [
        {
          name: "href",
          type: "string",
          default: "\"/\"",
          description: "Where home is. The zero is a link to it, so a press, Enter and opening in a new tab all work."
        },
        {
          name: "onHome",
          type: "() => void",
          description: "Called on arrival instead of following href, for a client-side router."
        },
        {
          name: "duration",
          type: "number (ms)",
          default: "2200",
          description: "How long the walk takes. A second press skips it."
        },
        {
          name: "colors",
          type: "string[]",
          default: "night to morning",
          description: "Six hex colours: five hours from night to sunrise, then the morning at home. The number itself takes the text colour."
        },
        {
          name: "label / hint",
          type: "string / string | null",
          default: "\"Go back home\" / set",
          description: "The link's name for screen readers, and the line under the picture. null hides the line."
        }
      ]
    }
  ],
  handles: [
    "Shares one ErrorLayout across three pages: an `art` slot about 160px tall, a code, a title, a description, actions and a footer line, centred and readable at 360px.",
    "Builds the 404 search box as a real form that submits to `${action}?q=` through searchUrl, or hands the query to `onSearch`, and lists three to six popular links.",
    "Retries the 500 page with `onRetry` and shows a spinner on the button while the returned promise settles.",
    "Copies an error report on the 500 page with the error ID, the page path and an ISO time, and the Copy link reads Copied for about a second and a half.",
    "Turns the maintenance `eta` into a clock time and \"in about 40 minutes\" through etaText, rounds it, and refreshes it every 30 seconds after mount.",
    "Turns the zero of a 404 into a tunnel with `NotFoundTunnel`: pull either side open, or press it, and you walk through five paper landscapes to a house in the morning. The page's own link home is always there.",
    "Validates the notify-me email with isEmail, shows the thrown message under the field when `onSubscribe` fails, and swaps the form for a thanks line once it succeeds."
  ],
  states: [
    {
      state: "First render",
      moves: "Nothing. The page paints as it is; the ETA reads Checking the time until mount",
      timing: "none"
    },
    {
      state: "Tunnel: pointer over it",
      moves: "The zero opens a little, the 4s make room, and the far end follows the pointer",
      timing: "spring, still again at rest"
    },
    {
      state: "Tunnel: pulled",
      moves: "The zero follows the hand and each zero behind it follows the one in front. Let go under half way, press Escape or lose the pointer, and it closes",
      timing: "spring"
    },
    {
      state: "Tunnel: the walk home",
      moves: "Through night, mountains, dusk, a town and sunrise to the house, then your home page. Escape turns round, a second press goes at once",
      timing: "2.2s (duration)"
    },
    {
      state: "Tunnel: reduced motion",
      moves: "A press goes home at once; pulling still opens the zero under the hand",
      timing: "none"
    },
    {
      state: "Hover a popular link",
      moves: "The arrow nudges to the right",
      timing: "120ms, ease out"
    },
    {
      state: "ETA refresh",
      moves: "The relative time and the clock are recalculated",
      timing: "every 30s, no animation"
    },
    {
      state: "Retry",
      moves: "The button shows its spinner until the promise settles",
      timing: "none"
    },
    {
      state: "Error ID copied",
      moves: "The Copy link reads Copied, then goes back",
      timing: "none"
    },
    {
      state: "Subscribe fails",
      moves: "An alert with the message appears under the field",
      timing: "none"
    }
  ],
  worksWith: [
    {
      slug: "empty-states",
      title: "Empty states",
      note: "Pairs with it: pass one of its drawings as `art` on any of the three pages."
    },
    {
      slug: "input",
      title: "Input",
      note: "Installed with it. The 404 search and the notify-me field are its inputs, the second with an invalid state."
    },
    {
      slug: "button",
      title: "Button",
      note: "Installed with it. Try again and Notify me use its loading state."
    }
  ],
  notes: [],
  whenToUse: [
    "Your 404 with search and popular links, so a dead link still leads somewhere.",
    "A 500 with retry and an error ID people can paste into a support request.",
    "Planned downtime with a live ETA and a way to hear when it is back."
  ],
  whenNotToUse: [
    "A list or search with nothing in it yet: use [Empty States](/docs/empty-states).",
    "A failed action the page can recover from: use [Toast](/docs/toast)."
  ]
};

export default meta;
