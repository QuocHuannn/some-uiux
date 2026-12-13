"use client";

import { CodeBlock, type CodeLines, type CodeToken } from "@/components/ui/some-uiux/code-block/code-block";

export const title = "Bring your own highlighter";

const RUST = `use std::collections::HashMap;

/// Count words, case-insensitively.
fn count(text: &str) -> HashMap<String, usize> {
    let mut seen = HashMap::new();
    for word in text.split_whitespace() {
        *seen.entry(word.to_lowercase()).or_insert(0) += 1;
    }
    seen
}`;

/** Stand-in for a Shiki call: code and language in, tokens per line out. Here every line stays one plain token. */
function highlightRust(code: string): CodeLines {
  return code.split("\n").map((line): CodeToken[] => [{ kind: "plain", text: line }]);
}

export default function CodeBlockHighlighterExample() {
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <CodeBlock filename="count.rs" language="rust" lineNumbers highlight={highlightRust} code={RUST} />
      <p className="mt-0.5 text-[13px] leading-relaxed text-muted-foreground">
        Tokens come from the <code className="font-mono text-[12px]">highlight</code> prop, so the block loads no highlighter of its own; this one returns plain text. The block&apos;s own tokenizer does not know Rust.
      </p>
    </div>
  );
}
