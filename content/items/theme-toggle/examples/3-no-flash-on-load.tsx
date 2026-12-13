"use client";

export const title = "No flash on load";

export default function NoFlashExample() {
  return (
    <p className="px-4 py-4 text-[14px] leading-relaxed text-muted-foreground">
      The toggle renders the same on the server and the client and reads the saved theme after mount. Put <code className="font-mono text-[13px]">themeScript()</code> in an inline
      script in the head so the class is right before the first paint.
    </p>
  );
}
