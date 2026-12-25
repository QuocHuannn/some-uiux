/* Addresses, checks and sizes for the composer. No React. */

export interface MailContact {
  name: string;
  email: string;
  /** Photo URL. Initials without it. */
  avatar?: string;
  /** One muted line: who they are. */
  note?: string;
  /** IANA zone such as "Europe/Lisbon": the chip then says what time it is there. */
  timeZone?: string;
}

export type MailField = "to" | "cc" | "bcc";

/** Good enough to catch a slip of the hand; only the mail server knows whether the address exists. */
export const isAddress = (s: string) => /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>".]{2,}$/.test(s);

/** Reads what people paste: "a@b.co, Ana Costa <ana@costa.pt>; c@d.org", one per line or not. */
export function readAddresses(text: string): { email: string; name?: string }[] {
  return (text.match(/(?:"[^"\n]*"|[^;\n\r])+/g) ?? [])
    .flatMap((piece) =>
      // A comma belongs to the name when it is in quotes, or when there is one address and it comes last: Ruiz, Carmen <c@ruiz.es>.
      /^[^@"<>]*<[^<>\s]+>\s*$/.test(piece) ? [piece] : (piece.match(/(?:"[^"\n]*"|[^,])+/g) ?? []),
    )
    .map((part) => part.trim())
    .filter(Boolean)
    .flatMap((part) => {
      const named = /^"?([^"<]*?)"?\s*<\s*([^<>\s]+)\s*>$/.exec(part);
      if (named) return [{ email: named[2]!, name: named[1]!.trim() || undefined }];
      // "a@b.co c@d.org": spaces only separate when every piece is an address.
      const words = part.split(/\s+/);
      return words.length > 1 && words.every(isAddress) ? words.map((email) => ({ email })) : [{ email: part }];
    });
}

export const sameAddress = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();

/** Up to `limit` people whose name, address or note starts a word with what was typed, best first. */
export function suggest(contacts: readonly MailContact[], typed: string, taken: readonly string[], limit = 5): MailContact[] {
  const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const q = plain(typed.trim());
  if (!q) return [];
  const rank = (c: MailContact) => {
    const name = plain(c.name);
    if (name.startsWith(q) || plain(c.email).startsWith(q)) return 0;
    if (name.split(/[\s-]+/).some((w) => w.startsWith(q))) return 1;
    return plain(`${c.note ?? ""} ${c.email}`).includes(q) || name.includes(q) ? 2 : 3;
  };
  return contacts
    .filter((c) => !taken.some((t) => sameAddress(t, c.email)))
    .map((c) => ({ c, r: rank(c) }))
    .filter((x) => x.r < 3)
    .sort((a, b) => a.r - b.r)
    .slice(0, limit)
    .map((x) => x.c);
}

export const fileSize = (bytes: number) => (bytes < 1000 ? `${bytes} B` : bytes < 999_500 ? `${Math.round(bytes / 1000)} KB` : `${(bytes / 1_000_000).toFixed(1)} MB`);

/** The message talks about a file. Quoted lines (">") do not count. */
export const mentionsFile = (subject: string, body: string) =>
  /\b(attach(ed|ment|ments|ing)?|enclosed)\b/i.test(
    `${subject}\n${body
      .split("\n")
      .filter((l) => !l.startsWith(">"))
      .join("\n")}`,
  );
