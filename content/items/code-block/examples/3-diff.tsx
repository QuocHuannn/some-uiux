import { CodeBlock } from "@/components/ui/some-uiux/code-block/code-block";

export const title = "Diff";

const DIFF = `@@ -12,7 +12,7 @@ export function Composer() {
   const [value, setValue] = useState("");
-  const send = () => onSend(value);
+  const send = () => value.trim() && onSend(value.trim());
   return (
     <form onSubmit={send}>`;

export default function CodeBlockDiffExample() {
  return (
    <div className="mx-auto w-full max-w-[640px]">
      <CodeBlock filename="composer.tsx" language="diff" code={DIFF} />
    </div>
  );
}
