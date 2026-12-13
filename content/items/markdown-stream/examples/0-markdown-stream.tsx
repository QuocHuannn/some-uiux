"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MarkdownStream } from "@/components/ui/some-uiux/markdown-stream/markdown-stream";
import { Button } from "@/components/ui/some-uiux/button";
import { SegmentedControl } from "@/components/ui/some-uiux/segmented-control";
import { ExamplePanel, PanelControls, PanelRow } from "@/components/docs/example-kit";

export const title = "Markdown Stream";
export const flush = true;

const ANSWER = `## Rotating the signing key

Rotate the key **before** the old one expires, so no request is ever signed with a key the server no longer accepts. The whole change takes about *ten minutes* and needs no downtime.

1. Create the new key and keep the old one active:
   \`\`\`bash
   keys create --name signing-2027 --algorithm ed25519
   \`\`\`
2. Deploy with both keys in \`VERIFY_KEYS\`, the new one first.
3. Switch \`SIGNING_KEY\` to the new key and deploy again.
   - Watch the error rate for an hour.
   - If it rises, switch back: the old key still verifies.

| Step | Downtime | Can roll back |
|:-----|:--------:|--------------:|
| Add the new key | None | Yes |
| Sign with it | None | Yes |
| Retire the old key | None | No |

> Retire the old key only after the longest token lifetime has passed, usually **24 hours**.

- [x] New key created
- [x] Both keys deployed
- [ ] Old key retired

Full steps are in the [rotation runbook](https://example.com/runbooks/key-rotation).`;

const SPEEDS = { slow: 18, normal: 45, fast: 120 } as const;
type Speed = keyof typeof SPEEDS;

/** Model-like tokens: word pieces of up to 5 characters, so markers like ** and \`\`\` arrive split. */
const TOKENS = ANSWER.match(/\s+|[^\s]{1,5}/g) ?? [];

export default function MarkdownStreamExample() {
  const [speed, setSpeed] = useState<Speed>("normal");
  const [count, setCount] = useState(0);
  const [running, setRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);

  const play = useCallback((from: number, pace: Speed) => {
    clearInterval(timer.current);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setCount(TOKENS.length);
      setRunning(false);
      return;
    }
    setCount(from);
    setRunning(true);
    let n = from;
    timer.current = setInterval(() => {
      if (document.hidden) return;
      n = Math.min(TOKENS.length, n + 1);
      setCount(n);
      if (n >= TOKENS.length) {
        clearInterval(timer.current);
        setRunning(false);
      }
    }, 1000 / SPEEDS[pace]);
  }, []);

  useEffect(() => {
    // Starts on mount, like a reply arriving.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    play(0, "normal");
    return () => clearInterval(timer.current);
  }, [play]);

  const text = TOKENS.slice(0, count).join("");
  const streaming = running || (count > 0 && count < TOKENS.length);

  return (
    <div className="flex justify-center px-4 py-10">
      <div className="w-full max-w-[620px] rounded-2xl border bg-card px-5 py-4 shadow-xs">
        <MarkdownStream text={text} streaming={streaming} aria-label="Assistant reply" />
      </div>
      <ExamplePanel>
        <PanelControls>
          <PanelRow label="Speed">
            <SegmentedControl
              aria-label="Speed"
              size="sm"
              value={speed}
              onValueChange={(v) => {
                setSpeed(v as Speed);
                if (running) play(count, v as Speed);
              }}
              options={[
                { value: "slow", label: "Slow" },
                { value: "normal", label: "Normal" },
                { value: "fast", label: "Fast" },
              ]}
            />
          </PanelRow>
        </PanelControls>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => play(0, speed)}>
            Replay
          </Button>
          <Button
            size="sm"
            variant="secondary"
            disabled={count >= TOKENS.length}
            onClick={() => {
              if (running) {
                clearInterval(timer.current);
                setRunning(false);
              } else play(count, speed);
            }}
          >
            {running ? "Pause" : "Resume"}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => { clearInterval(timer.current); setRunning(false); setCount(TOKENS.length); }}>
            Show all
          </Button>
        </div>
      </ExamplePanel>
    </div>
  );
}
