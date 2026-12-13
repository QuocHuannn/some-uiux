import type { ItemMeta } from "@/content/types";

const meta: ItemMeta = {
  slug: "provider-keys",
  title: "Provider Keys",
  description: "Bring your own keys: one row per model provider with the key masked to its start and last 4 characters, where it may be used, a monthly spend limit, when it was last used and a connection test; plus the proxy keys you hand to apps and teammates, each with its own spend and request limits and a secret shown once.",
  section: "Blocks",
  category: "Gateway & models",
  usedFor: ["Bring-your-own-key settings for a multi-model product", "Check which provider keys work", "Cap what one provider key may spend", "Issue per-app keys with their own limits"],
  examples: [{ title: "Provider Keys", controls: ["Data", "Keys Empty Loading", "Actions", "Succeed Fail"], registry: ["provider-keys"] }],
  registry: ["provider-keys"],
  props: [
    {
      rows: [
        { name: "providers", type: "ModelProvider[]", description: "{ id, name, monogram?, keyPrefix? } in the order to list them. A provider with no key gets a Not connected row with Add key. keyPrefix lets the add form refuse a key from the wrong provider." },
        {
          name: "defaultKeys",
          type: "ProviderKey[]",
          description: "{ id, providerId, name, prefix, last4, scope, limit?: { amount, spent }, lastUsed?, status?: \"ok\" | \"failing\" | \"untested\", statusMessage? }. Only the start and the last 4 characters are ever shown.",
        },
        { name: "defaultProxyKeys", type: "ProxyKey[]", description: "{ id, name, providerKeyId, last4, createdBy, lastUsed?, limits: [{ kind: \"cost\" | \"requests\", quota, used, window: \"minute\" | \"hour\" | \"day\" | \"month\" }] }." },
        { name: "scopes", type: "string[]", default: "[\"All projects\"]", description: "Choices for Use for in the add form." },
        { name: "now", type: "number", description: "The clock Used … ago counts from. Pass a fixed value so the server and the browser agree." },
        { name: "loading", type: "boolean", default: "false", description: "Skeleton rows instead of the keys." },
        { name: "onTest", type: "(key) => Promise<{ ok, latencyMs?, message? }>", description: "Test pressed, and after a key is added or replaced. The row shows Connected or Failing with the message. Leave out to hide Test." },
        { name: "onAddKey", type: "(input) => Promise<Partial<ProviderKey> | void>", description: "{ providerId, name, key, scope, monthlyLimit }. Return the stored key's fields (id …) to use them. Throw to keep the dialog open with the message." },
        { name: "onUpdateKey", type: "(key, { key?, monthlyLimit? }) => Promise<void>", description: "Replace key or the limit dialog saved." },
        { name: "onDeleteKey / onRevokeProxyKey", type: "(key) => Promise<void>", description: "After the confirmation. Deleting a provider key revokes the proxy keys that run on it." },
        { name: "onCreateProxyKey", type: "(input) => Promise<string>", description: "{ name, providerKeyId, limits }. Return the new key's secret; it is shown once with Copy. Default: a random key made in the browser, for demos." },
        { name: "currency / locale / timeZone", type: "string", default: "\"USD\" / \"en-US\" / \"UTC\"", description: "How money and dates read; money fields take the currency's symbol and the locale's digits." },
        { name: "title / description", type: "ReactNode", default: "\"Provider keys\"", description: "Header text." },
        { name: "className", type: "string", description: "Classes on the outer section." },
      ],
    },
  ],
  handles: [
    "One row per key with a neutral monogram, the masked key (read out as its last 4 characters), what it is for, its monthly spend against its limit, its status and when it was last used.",
    "Providers with no key are listed too, as Not connected, with their own Add key.",
    "Test runs a connection check with a spinner on the button, then shows Connected or Failing with the provider's message; added and replaced keys are tested on their own.",
    "Add key checks the key before sending it: no spaces, long enough, and the provider's own prefix when it has one.",
    "A menu per key to set or change its limit, replace it (proxy keys keep working) or delete it (the confirmation names the proxy keys revoked with it).",
    "Proxy keys with the key they run on, who made them, and a bar per limit (spend or requests per minute, hour, day or month); create one with up to 4 limits and copy its secret once.",
    "Announces tests, additions and deletions in a polite live region and moves focus to a nearby action when a row disappears.",
  ],
  states: [
    { state: "Testing", moves: "Spinner in Test; the status reads Testing…", timing: "until the check returns" },
    { state: "Dialog", moves: "Fades in from 4px below", timing: "180 ms" },
    { state: "Over 80% / at the limit", moves: "Limit bar turns amber / red", timing: "instant" },
  ],
  worksWith: [
    { slug: "spend-limits", title: "Spend Limits", note: "The workspace-wide monthly limit." },
    { slug: "rate-limit-rules", title: "Rate Limit Rules", note: "Request and token limits per key or user." },
    { slug: "secret-field", title: "Secret Field", note: "Shows the new proxy key once." },
  ],
  notes: [
    {
      title: "Security",
      paragraphs: [
        "The block never needs a stored key in full: rows take only a prefix and the last 4 characters. A pasted key lives in the add form's state until it is sent through onAddKey; a new proxy key's secret lives in the creation dialog until it closes.",
      ],
    },
  ],
  whenToUse: ["Settings where a workspace connects its own model-provider accounts.", "Issuing keys to apps or teammates that should not see the provider key."],
  whenNotToUse: ["The product's own API keys for customers: use an API keys screen.", "Showing one secret value: use [Secret Field](/docs/secret-field)."],
};

export default meta;
