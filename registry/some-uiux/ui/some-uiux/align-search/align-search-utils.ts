/* Finding the typed letters in a name, without regard for capitals and accents. No React. */

const fold = (s: string) => s.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().replace(/đ/g, "d").replace(/ß/g, "ss");

/** Where `query` sits in `text`, as [start, end) in `text` itself. A word that begins with it wins over one that has it inside. */
export function findMatch(text: string, query: string): [number, number] | null {
  const q = fold(query);
  if (!q) return [0, 0];
  // Every folded letter remembers which letter it came from: "ß" is two, an accent of its own is none.
  let folded = "";
  const from: number[] = [];
  let i = 0;
  for (const ch of text) {
    const f = fold(ch);
    for (let k = 0; k < f.length; k++) from.push(i);
    folded += f;
    i += ch.length;
  }
  from.push(text.length);
  let best = -1;
  for (let at = folded.indexOf(q); at >= 0; at = folded.indexOf(q, at + 1)) {
    if (best < 0) best = at;
    if (at === 0 || /[^\p{L}\p{N}]/u.test(folded[at - 1]!)) {
      best = at;
      break;
    }
  }
  if (best < 0) return null;
  let end = from[best + q.length]!;
  // Take a loose accent along with its letter.
  while (end < text.length && /\p{Mn}/u.test(text[end]!)) end++;
  return [from[best]!, end];
}

export interface Found<T> {
  option: T;
  match: [number, number];
}

/** Options that have the letters, best first: the name starts with them, then a word does, then anywhere. Otherwise in the order given. */
export function search<T extends { label: string }>(options: readonly T[], query: string, own = false): Found<T>[] {
  const q = query.trim();
  const all = options.flatMap((option): (Found<T> & { rank: number })[] => {
    const match = findMatch(option.label, q);
    // Results that come from a search elsewhere may have matched on something that is not in the name.
    if (!match) return own ? [{ option, match: [0, 0], rank: 0 }] : [];
    const before = option.label[match[0] - 1];
    return [{ option, match, rank: match[0] === 0 ? 0 : before && /[^\p{L}\p{N}]/u.test(before) ? 1 : 2 }];
  });
  return own ? all : all.sort((a, b) => a.rank - b.rank);
}
