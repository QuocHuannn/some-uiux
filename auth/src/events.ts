/** Event types a signed-in browser may record. `sign_in` is recorded by the server only. */
export const CLIENT_EVENT_TYPES = ["copy_code", "star_prompt_shown", "star_prompt_clicked"] as const;
/**
 * What was copied: an item's source or example code, one file, the agent prompt, the page as Markdown, or a hand-off to
 * an AI app; of a style kit (item `kit-<id>`, or `kits` for the prompt that lets the agent choose), its prompt or command.
 */
export const COPY_KINDS = ["source", "example", "file", "prompt", "markdown", "ai_handoff", "kit_prompt", "kit_command"] as const;

export type ClientEventType = (typeof CLIENT_EVENT_TYPES)[number];
export type CopyKind = (typeof COPY_KINDS)[number];

export interface ClientEvent {
  type: ClientEventType;
  item?: string;
  kind?: CopyKind;
}

export const SLUG = /^[a-z0-9][a-z0-9._/-]{0,119}$/;

/** Strict parse of a POST /api/events body: known keys only, known values only. */
export function parseEvent(body: unknown): { ok: true; event: ClientEvent } | { ok: false; error: string } {
  if (!body || typeof body !== "object" || Array.isArray(body)) return { ok: false, error: "body must be an object" };
  const b = body as Record<string, unknown>;
  const extra = Object.keys(b).filter((k) => k !== "type" && k !== "item" && k !== "kind");
  if (extra.length) return { ok: false, error: `unknown field: ${extra[0]}` };
  if (!CLIENT_EVENT_TYPES.includes(b.type as ClientEventType)) return { ok: false, error: "unknown type" };
  const type = b.type as ClientEventType;
  if (type !== "copy_code") {
    if (b.item !== undefined || b.kind !== undefined) return { ok: false, error: `${type} takes no item or kind` };
    return { ok: true, event: { type } };
  }
  if (typeof b.item !== "string" || !SLUG.test(b.item)) return { ok: false, error: "item must be an item slug" };
  if (!COPY_KINDS.includes(b.kind as CopyKind)) return { ok: false, error: `kind must be one of ${COPY_KINDS.join(", ")}` };
  return { ok: true, event: { type, item: b.item, kind: b.kind as CopyKind } };
}
