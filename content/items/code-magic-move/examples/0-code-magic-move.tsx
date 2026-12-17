"use client";

import { CodeMagicMove, type CodeStep } from "@/components/ui/some-uiux/code-magic-move/code-magic-move";

export const title = "Code Magic Move";
export const flush = true;

const STEPS: CodeStep[] = [
  {
    title: "A bucket of tokens",
    note: "Ten requests a minute, counted by hand.",
    code: `class Bucket:
    def __init__(self, size):
        self.size = size
        self.tokens = size`,
  },
  {
    title: "Spend one per call",
    note: "take() says no once the bucket is empty.",
    code: `class Bucket:
    def __init__(self, size):
        self.size = size
        self.tokens = size

    def take(self):
        if self.tokens == 0:
            return False
        self.tokens -= 1
        return True`,
  },
  {
    title: "Refill with time",
    note: "Tokens drip back in at a steady rate.",
    code: `import time

class Bucket:
    def __init__(self, size, per_second):
        self.size = size
        self.tokens = size
        self.rate = per_second
        self.stamp = time.monotonic()

    def take(self):
        if self.tokens == 0:
            return False
        self.tokens -= 1
        return True`,
  },
  {
    title: "Top up before each take",
    note: "The refill runs lazily, only when someone asks.",
    code: `import time

class Bucket:
    def __init__(self, size, per_second):
        self.size = size
        self.tokens = size
        self.rate = per_second
        self.stamp = time.monotonic()

    def take(self):
        now = time.monotonic()
        gained = (now - self.stamp) * self.rate
        self.tokens = min(self.size, self.tokens + gained)
        self.stamp = now
        if self.tokens < 1:
            return False
        self.tokens -= 1
        return True`,
  },
  {
    title: "Guard it for threads",
    note: "One lock around the whole take.",
    code: `import threading
import time

class Bucket:
    def __init__(self, size, per_second):
        self.size = size
        self.tokens = size
        self.rate = per_second
        self.stamp = time.monotonic()
        self.lock = threading.Lock()

    def take(self):
        with self.lock:
            now = time.monotonic()
            gained = (now - self.stamp) * self.rate
            self.tokens = min(self.size, self.tokens + gained)
            self.stamp = now
            if self.tokens < 1:
                return False
            self.tokens -= 1
            return True`,
  },
];

export default function CodeMagicMoveExample() {
  return (
    <div className="mx-auto w-full max-w-[640px] px-4 py-10 sm:py-14">
      <CodeMagicMove steps={STEPS} language="python" filename="bucket.py" label="Building a token bucket" />
    </div>
  );
}
