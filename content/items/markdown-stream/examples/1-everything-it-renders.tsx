"use client";

import { MarkdownStream } from "@/components/ui/some-uiux/markdown-stream/markdown-stream";

export const title = "Everything it renders";

const TEXT = `# Release notes, 4.2

A **minor** release with *one* breaking change, ~~two~~ none of them in the public API. See <https://example.com/changelog> or the [migration guide](/docs/getting-started#upgrade).

## What changed

### Search
Results now stream in as they are found. Long result titles wrap instead of being cut, and \`Esc\` clears the box.

### Exports
3. CSV keeps the column order you see.
4. Dates are ISO 8601:
   - in the file, \`2026-12-04\`
   - in the preview, your locale
     - with the weekday when there is room
5. Large exports run in the background.

## Checklist

- [x] Read the breaking change
- [x] Update the client to 4.2
- [ ] Remove the old \`exportV1\` calls

## Limits

| Plan | Seats | Exports a day | Price |
|:-----|:-----:|--------------:|------:|
| Free | 3 | 10 | $0 |
| Team | 25 | 500 | $12 |
| Business | Unlimited | Unlimited | $28 |

> The old export endpoint keeps working until **March 1**.
> After that it answers \`410 Gone\`.

\`\`\`ts
const file = await exports.create({ format: "csv", columns: "visible" });
\`\`\`

---

Model output is not trusted: <b>raw HTML</b> stays text, and a [script link](javascript:alert(1)) loses its target.`;

export default function EverythingExample() {
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <MarkdownStream text={TEXT} />
    </div>
  );
}
