import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  "slug": "oauth-consent",
  "title": "OAuth Consent",
  "description": "The Authorize-app screen OAuth and MCP clients send people to: the app and the account side by side, what it asks for in plain words with risky scopes marked, where the answer goes, Deny and Allow. Plus a Connected apps list to revoke access.",
  "section": "Blocks",
  "category": "Account & Settings",
  "usedFor": [
    "OAuth authorization page",
    "MCP server and agent sign-in",
    "Connected apps settings",
    "Third-party integrations"
  ],
  "examples": [
    {
      "title": "Authorize app",
      "controls": [
        "App",
        "Verified Unverified",
        "State",
        "Ready Loading Invalid",
        "Demo",
        "Start over"
      ],
      "registry": [
        "oauth-consent"
      ],
    },
    {
      "title": "Connected apps",
      "controls": [
        "State",
        "List Loading Errors",
        "Data",
        "Empty / Reset"
      ],
      "registry": [
        "oauth-consent"
      ],
    }
  ],
  "registry": [
    "oauth-consent"
  ],
  "props": [
    {
      "title": "OAuthConsent",
      "rows": [
        {
          "name": "app",
          "type": "{ name, logo?, publisher?, verified?, website?, privacyHref?, termsHref? }",
          "description": "The client. Without a logo it gets a monogram tile. Unverified apps get a badge and a caution line."
        },
        {
          "name": "account",
          "type": "{ name, email, avatar? }",
          "description": "The account that will grant access."
        },
        {
          "name": "scopes",
          "type": "{ id, label, description?, level? }[]",
          "description": "Plain-language scopes. level read (default), write (marked Can change) or sensitive (marked, with a warning line)."
        },
        {
          "name": "redirectUri",
          "type": "string",
          "description": "Where the answer goes. https shows the host; http and app schemes keep the scheme (http://…, myapp://callback) so a downgrade or a lookalike stands out."
        },
        {
          "name": "onDecision",
          "type": "(allow, signal) => Promise<{ ok } | { ok: false, error }>",
          "description": "Record the answer; the block then shows Connected or Access denied and you redirect."
        },
        {
          "name": "onSwitchAccount",
          "type": "() => void",
          "description": "Adds Not you? next to the email."
        },
        {
          "name": "invalid",
          "type": "ReactNode",
          "description": "Shows a This sign-in link doesn't work card with your message."
        },
        {
          "name": "loading",
          "type": "boolean",
          "default": "false",
          "description": "Skeletons while the client loads; buttons off."
        }
      ]
    },
    {
      "title": "AuthorizedApps",
      "rows": [
        {
          "name": "apps",
          "type": "{ id, app, scopes: string[], authorizedAt, lastUsed? }[]",
          "description": "Apps that hold access."
        },
        {
          "name": "onRevoke",
          "type": "(id, signal) => Promise<…>",
          "description": "Called after the confirm dialog. Remove the app from apps on ok."
        },
        {
          "name": "loading",
          "type": "boolean",
          "default": "false",
          "description": "Skeleton rows."
        }
      ]
    }
  ],
  "handles": [
    "Marks scopes that change data or act for the person, so Allow is an informed choice.",
    "Shows the redirect host and the publisher's check status, the two things that expose a phishing client.",
    "Scrolls a long scope list inside the card while Deny and Allow stay pinned.",
    "Covers loading, an invalid request, an error from onDecision, and the after-answer screens.",
    "Revoke from the list asks first; focus goes back to the row's button on cancel or failure, and to the list heading once the row is gone.",
    "Forgets its own revoked marks when the parent passes a new list, so an app that is allowed again shows."
  ],
  "states": [
    {
      "state": "Loading",
      "moves": "Skeleton tile, title and scopes; buttons disabled",
      "timing": "pulse, still under reduced motion"
    },
    {
      "state": "Pending",
      "moves": "The pressed button spins, the other is disabled",
      "timing": "none"
    },
    {
      "state": "Allowed / denied",
      "moves": "A confirmation card with focus on its heading",
      "timing": "none"
    },
    {
      "state": "Invalid",
      "moves": "A plain card explains the link doesn't work",
      "timing": "none"
    }
  ],
  "worksWith": [
    {
      "slug": "permission-grant",
      "title": "Permission Grant",
      "note": "For an in-app capability request rather than an OAuth client."
    },
    {
      "slug": "device-login",
      "title": "Device Login",
      "note": "The same consent for a CLI that signs in with a code."
    },
    {
      "slug": "auth-card",
      "title": "Auth",
      "note": "Sign the person in first, then show the consent."
    }
  ],
  "notes": [
    {
      "title": "Accessibility",
      "paragraphs": [
        "The consent is a section named by its heading; the scope list is labelled by its own heading. Risk levels are words (Can change, Sensitive) as well as colour. Status changes are announced in a polite live region, and the result screen takes focus on its heading."
      ]
    }
  ],
  "whenToUse": [
    "Your product is an OAuth provider: other apps, agents or MCP clients ask to use people's accounts.",
    "A settings page listing apps that hold access."
  ],
  "whenNotToUse": [
    "An agent asking for a tool permission mid-conversation: use [Permission Grant](/docs/permission-grant).",
    "Signing a person in with another provider: use [Auth](/docs/auth-card)."
  ]
};

export default meta;
